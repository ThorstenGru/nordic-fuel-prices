import os
import sys
import unittest
from datetime import datetime, timezone

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import deckel_page as page  # noqa: E402


def row(day, e5):
    p = {"e5": e5, "e10": e5 - 60, "diesel": e5 + 100}
    return {"published_on": f"2027-01-{day - 1:02d}", "valid_from": f"2027-01-{day:02d}T11:00:00Z", "regular": p, "motorway": {k: v + 350 for k, v in p.items()}}


STORE = {"enabled": True, "end": "2027-04-30T22:00:00Z", "caps": [row(6, 2050), row(7, 2070)]}
NOW = datetime(2027, 1, 7, 12, tzinfo=timezone.utc)


class Page(unittest.TestCase):
    def test_no_value_shows_no_number(self):
        html = page.body({"enabled": False, "end": STORE["end"], "caps": STORE["caps"]}, [], NOW)
        self.assertIn("Noch kein gültiger", html)
        self.assertNotIn("2,05", html)

    def test_current_value_history_and_statistics(self):
        st = [{"prices": [{"fuel_type": "E5", "price": 2.06, "checked_at": "2027-01-07T11:30:00Z"}]}] * 30
        html = page.body(STORE, st, NOW)
        for part in ("2,07 €", "2,05 €", "<svg", "100 %", "1,0 ct"):
            self.assertIn(part, html)


if __name__ == "__main__":
    unittest.main()
