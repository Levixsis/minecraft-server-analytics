"""Convert dated Java server logs to anonymous daily counts. Times are server-local."""
import argparse
from collections import defaultdict
import csv
from datetime import datetime, time, timedelta
import gzip
from pathlib import Path
import re
import sys

EVENT = re.compile(
    r"^\[(\d\d:\d\d:\d\d)\] \[Server thread/INFO\](?: \[[^\]]+\])?: "
    r"(?:(\w{1,16}) (joined|left) the game|Stopping server)\s*$"
)


def collect(paths):
    for path in paths:
        day = datetime.strptime(path.name[:10], "%Y-%m-%d").date()
        opener = gzip.open if path.suffix == ".gz" else open
        with opener(path, "rt", encoding="utf-8", errors="replace") as stream:
            for line in stream:
                match = EVENT.match(line)
                if match:
                    clock, name, action = match.groups()
                    yield datetime.combine(day, time.fromisoformat(clock)), name, action


def daily(events):
    active = {}
    segments = defaultdict(list)
    skipped = 0
    for stamp, name, action in sorted(events, key=lambda e: e[0]):
        if action == "joined":
            skipped += int(name in active)
            active[name] = stamp
            continue
        for player in ([name] if name else list(active)):
            start = active.pop(player, None)
            if start is None or stamp - start > timedelta(days=1):
                skipped += 1
                continue
            while start < stamp:
                end = min(stamp, datetime.combine(start.date() + timedelta(days=1), time()))
                segments[start.date()].append((start, end, player))
                start = end
    for day, spans in sorted(segments.items()):
        edges = [(s, 1) for s, _, _ in spans] + [(e, -1) for _, e, _ in spans]
        online = peak = 0
        for _, change in sorted(edges):
            online += change
            peak = max(peak, online)
        seconds = sum((e - s).total_seconds() for s, e, _ in spans)
        yield day.isoformat(), len({p for _, _, p in spans}), round(seconds / 3600, 4), peak
    if skipped or active:
        print(f"Skipped {skipped + len(active)} unmatched events or overlong sessions.", file=sys.stderr)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    args = parser.parse_args()
    paths = sorted(p for p in args.folder.iterdir()
                   if re.fullmatch(r"\d{4}-\d{2}-\d{2}(-\d+)?\.log(\.gz)?", p.name))
    rows = list(daily(collect(paths)))
    if not rows:
        parser.error("No completed sessions found in dated .log or .log.gz files.")
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(["date", "players", "hours", "peak"])
    writer.writerows(rows)
