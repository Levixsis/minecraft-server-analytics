import gzip
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from logs_to_csv import collect, daily


class TestActivity(unittest.TestCase):
    def test_midnight_and_stop(self):
        with TemporaryDirectory() as directory:
            first = Path(directory) / "2026-01-01-1.log.gz"
            second = Path(directory) / "2026-01-02-1.log"
            with gzip.open(first, "wt") as stream:
                stream.write("[23:00:00] [Server thread/INFO]: Alex joined the game\n")
            second.write_text(
                "[00:15:00] [Server thread/INFO]: <Alex> Fake joined the game\n"
                "[00:30:00] [Server thread/INFO]: Sam joined the game\n"
                "[01:00:00] [Server thread/INFO]: Alex left the game\n"
                "[01:30:00] [Server thread/INFO]: Stopping server\n")
            self.assertEqual(list(daily(collect([second, first]))),
                             [("2026-01-01", 1, 1, 1), ("2026-01-02", 2, 2, 2)])


if __name__ == "__main__":
    unittest.main()
