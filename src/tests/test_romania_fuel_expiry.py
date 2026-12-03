import os
import sys
import unittest
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from scrapers.romania import expire_carried_fuels  # noqa: E402


class ExpireCarriedFuels(unittest.TestCase):
    """S-7: a fuel that vanished at the source must not live as long as the station's other fuels keep refreshing it."""
    def test_only_old_peco_fuels_go(self):
        now = datetime.now(timezone.utc)
        old, fresh = (now - timedelta(days=5)).isoformat(), (now - timedelta(hours=2)).isoformat()
        peco = {"source": "peco-online.ro", "_prices": {"E5": (7.1, "L"), "DIESEL": (7.3, "L", fresh), "LPG": (3.1, "L", old)}}
        official = {"source": "monitorul", "_prices": {"E5": (7.0, "L", old)}}
        n = expire_carried_fuels([peco, official], now - timedelta(days=3))
        self.assertEqual(n, 1)
        self.assertEqual(sorted(peco["_prices"]), ["DIESEL", "E5"])   # refreshed this run (2-tuple) and recent stay; the 5-day-old LPG goes
        self.assertIn("E5", official["_prices"])                      # official price times are the source's own: untouched

    def test_junk_time_is_kept_not_crashed(self):
        st = {"source": "peco-online.ro", "_prices": {"E5": (7.1, "L", "not a date")}}
        self.assertEqual(expire_carried_fuels([st], datetime.now(timezone.utc)), 0)


if __name__ == "__main__":
    unittest.main()
