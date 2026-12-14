# Minecraft Server Analytics

[Explore the simulated monitor](https://levixsis.github.io/minecraft-server-analytics/) or run the read-only collector on your Minecraft Java host. See when the most players were online together, compare player-hours across days and inspect tick performance if you have a separate metrics export.

[Download the dashboard](https://github.com/Levixsis/minecraft-server-analytics/archive/refs/heads/main.zip) · [Example CSV](example.csv) · [MIT license](LICENSE)

![Server monitor showing synthetic samples](monitor-preview.png)

## Live monitor

Install Python 3.12 and run these commands inside the extracted folder on the Minecraft host. A virtual environment is recommended.

```sh
python -m pip install -r requirements.txt
python monitor.py
```

Open [the local dashboard](http://127.0.0.1:8765/) on that machine. Ctrl+C stops the process. The service binds to loopback only, has no login and is intended for a trusted local machine. Keep it off the public internet.

- Samples run every five seconds. The collector keeps one hour in memory. Pause freezes the view while collection continues.
- CPU and RAM show total host usage. Disk shows usage of the volume containing the current folder. Use `--disk /path/to/world` to choose another volume.
- Player count, slots and ping come from Java server status on 127.0.0.1 port 25565. Use `--port 25566` for another local port. An unavailable status can mean the server is down, status replies are disabled or the port is wrong.
- For optional tick data, pass `--ticks /path/to/ticks.json`. Your own exporter must refresh a JSON file such as `{"tps":19.9,"mspt":22.4}` at least every 30 seconds. Missing or stale values appear as gaps. Tick time uses 50 ms as the meter scale.
- The GitHub Pages site and directly opened HTML use simulated monitor data. They cannot see your local collector.

## Player analytics

![Historical CSV charts](preview.png)

## Try the dashboard in one minute

[Open the player analytics demo](https://levixsis.github.io/minecraft-server-analytics/analytics.html), choose **7 days** and find the busiest day by hours played. Then switch to **Peak online**. Did the same day have the most people online together?

[Share feedback on GitHub](https://github.com/Levixsis/minecraft-server-analytics/issues/new?title=Dashboard+feedback+%E2%80%94+&body=Please+use+synthetic+examples+only.+This+report+is+public.+Omit+server+logs%2C+player+names%2C+IPs+and+private+files.%0A%0A-+Browser+and+device%0A-+What+I+tried+%28demo%2C+CSV+or+converter%29%0A-+What+I+expected%0A-+What+happened%0A-+One+thing+I+would+change%0A). Tell us where you got stuck or what you would change. Reports are public. Use the demo or invented examples and leave out real logs, player names and server addresses.

## Try it locally

1. Download and extract the ZIP. Keep the files together and open `analytics.html` in a modern browser.
2. Explore the generated demo. Switch between 7, 14 and 30 days. Hover, tap or focus a bar to read the value.
3. Choose **Import CSV** to load your own daily totals. **Export range** saves the selected days.

The page works offline. It reads the file into memory and makes no network requests for data. Reloading restores the demo. Keep real logs and reports outside the repository.

## Convert Java Edition logs

With Python 3.10+ and no extra packages, run this from the extracted directory. Replace the example path with a folder containing archived logs from one server.

```sh
python logs_to_csv.py "/path/to/server/logs" > daily.csv
```

Use a new output filename to avoid overwriting an existing report. In Windows PowerShell 5.1 use `python logs_to_csv.py "C:\server\logs" | Set-Content -Encoding utf8 daily.csv`. Import the resulting file into the dashboard.

The converter reads dated files such as `2026-11-02-1.log.gz` and `2026-11-03.log`. It expects lines like these.

```text
[15:30:00] [Server thread/INFO]: Alex joined the game
[16:45:00] [Server thread/INFO]: Alex left the game
```

It pairs events by player name, closes sessions at a server stop and splits playtime at local midnight. Only aggregate values go into the CSV. Use a consistent server clock. Missing events, restarts, daylight saving changes and custom log formats can affect counts. Unmatched events and sessions longer than 24 hours are skipped with a warning. Undated latest.log and days with no completed activity are omitted. TPS and tick time require a separate source.

## CSV format

Use an unquoted UTF-8 CSV up to 2 MB. Include one row per day. Use the first four columns alone or include both performance columns.

```csv
date,players,hours,peak,tps,mspt
2026-11-02,38,77.5,12,19.98,29.4
2026-11-03,41,95.2,15,20,32.8
```

- **players** counts distinct players active that day. The summary averages daily counts. A returning player can appear on multiple days.
- **hours** sums playtime across all players. **peak** is the highest simultaneous count.
- **tps** and **mspt** are daily mean ticks per second and milliseconds per tick. The TPS card weights each recorded day equally.
- Windows end on the newest date in the file. Missing dates leave gaps and do not count toward averages. Charts scale independently.

## Development

Install the monitor dependencies first. Run `node --test metrics.test.js` with Node.js 20+ and `python -B -m unittest` for the converter. Contributions with small synthetic log examples are welcome. Never paste real player logs into public issues.

Independent community project. No affiliation with Mojang or Microsoft.
