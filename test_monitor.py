import os
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import Mock
from monitor import sample


class MonitorTests(unittest.TestCase):
    def test_aggregate_only(self):
        server = Mock()
        server.status.return_value = SimpleNamespace(
            latency=12.3, players=SimpleNamespace(online=3, max=20, sample=["Private"]))
        row = sample(server, Path.cwd())
        self.assertEqual((row["players"], row["capacity"], row["latency"]), (3, 20, 12.3))
        self.assertNotIn("Private", str(row))
        self.assertIsNone(row["mspt"])

    def test_unavailable_and_stale(self):
        server = Mock()
        server.status.side_effect = TimeoutError
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "ticks.json"
            path.write_text('{"tps":19.9,"mspt":18.4}')
            row = sample(server, Path.cwd(), path)
            self.assertFalse(row["online"])
            self.assertIsNone(row["players"])
            self.assertEqual(row["tps"], 19.9)
            self.assertEqual(row["mspt"], 18.4)
            self.assertGreaterEqual(row["ram"], 0)
            os.utime(path, (100, 100))
            self.assertIsNone(sample(server, Path.cwd(), path)["tps"])
            path.write_text('{"tps":')
            self.assertIsNone(sample(server, Path.cwd(), path)["tps"])
