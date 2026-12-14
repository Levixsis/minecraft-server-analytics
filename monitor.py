"""Loopback-only dashboard. Start it on the machine running Minecraft Java."""
import argparse
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import math
from pathlib import Path
import threading
import time

from mcstatus import JavaServer
import psutil

ROOT = Path(__file__).resolve().parent
ASSETS = {"index.html": "text/html", "analytics.html": "text/html",
          "style.css": "text/css", "monitor.css": "text/css",
          "app.js": "text/javascript", "monitor.js": "text/javascript",
          "metrics.js": "text/javascript", "landscape.svg": "image/svg+xml"}


def sample(server, disk, ticks=None):
    memory = psutil.virtual_memory()
    row = dict(time=int(time.time()*1000), cpu=psutil.cpu_percent(),
               ram=memory.percent, disk=psutil.disk_usage(str(disk)).percent,
               players=None, capacity=None, latency=None, online=False, tps=None, mspt=None)
    try:
        status = server.status(tries=1)
        row.update(online=True, latency=round(status.latency, 1))
        if status.players is not None:
            row.update(players=status.players.online, capacity=status.players.max)
    except Exception:
        pass  # Keep host metrics available during restart or invalid status responses.
    if ticks:
        try:
            if abs(time.time()-ticks.stat().st_mtime) <= 30:
                values = json.loads(ticks.read_text(encoding="utf-8-sig"))
                for key in ("tps", "mspt"):
                    n = values.get(key)
                    if type(n) in (float, int) and math.isfinite(n) and n >= 0:
                        row[key] = n
        except (OSError, ValueError, AttributeError, OverflowError):
            pass
    return row


class Dashboard(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.headers.get("Host") != "127.0.0.1:8765":
            return self.send_error(403)
        name = self.path.split("?", 1)[0][1:] or "index.html"
        if name == "samples":
            mime = "application/json"
            body = json.dumps(list(self.server.history), allow_nan=False).encode()
        elif name in ASSETS:
            mime = ASSETS[name]
            body = (ROOT / name).read_bytes()
            if name == "index.html":
                body = body.replace(b'data-mode="demo"', b'data-mode="local"')
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header("Content-Type", mime+"; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def collect(http, args):
    server = JavaServer("127.0.0.1", args.port, timeout=2)
    psutil.cpu_percent()
    time.sleep(.25)
    while True:
        start = time.monotonic()
        http.history.append(sample(server, args.disk, args.ticks))
        time.sleep(max(.1, 5 - (time.monotonic()-start)))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--port", type=int, default=25565)
    cli.add_argument("--disk", type=Path, default=Path.cwd())
    cli.add_argument("--ticks", type=Path)
    args = cli.parse_args()
    if not args.disk.exists() or not 1 <= args.port <= 65535:
        cli.error("Use an existing disk path and valid Minecraft port.")
    with ThreadingHTTPServer(("127.0.0.1", 8765), Dashboard) as http:
        http.history = deque(maxlen=721)
        threading.Thread(target=collect, args=(http, args), daemon=True).start()
        print("Open http://127.0.0.1:8765/   Ctrl+C stops monitoring.")
        try:
            http.serve_forever()
        except KeyboardInterrupt:
            pass
