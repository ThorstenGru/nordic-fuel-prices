import os
import sys
import unittest
from datetime import date

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import events_2027 as ev  # noqa: E402


def e(cc="NO", d="2027-01-01", type="tax", **kw):
    return {"country": cc, "date": d, "type": type, "petrol_delta": 0.25, "diesel_delta": -0.91, "currency": "NOK",
            "status": "confirmed", "verification": "multi", "source_url": "https://x", **kw}


class Events(unittest.TestCase):
    def test_only_checked_and_decided_entries_are_public(self):
        got = ev.published()
        self.assertTrue(got)
        self.assertTrue(all(x["verification"] == "multi" and x["status"] != "pending" for x in got))

    def test_negative_and_unknown_amounts(self):
        self.assertEqual(ev.amounts(e()), "petrol +0.25 NOK/l · diesel -0.91 NOK/l")
        self.assertIn("amount unknown", ev.amounts(e(petrol_delta=None)))

    def test_notice_window(self):
        rows = [e()]
        for day, shown in ((date(2026, 12, 24), False), (date(2026, 12, 25), True), (date(2027, 1, 15), True), (date(2027, 1, 16), False)):
            self.assertEqual(bool(ev.notice_html([("NO", "Norway")], day, events=rows)), shown, day)

    def test_chart_marks_stay_in_range(self):
        self.assertEqual(ev.chart_marks("DE", "2026-09-01", "2026-12-28", events=[e("DE")]), [("2026-10-01", "Tankrabatt Start")])

    def test_calendar_lists_country_and_source(self):
        html = ev.calendar_body({"NO": "Norway"}, events=[e()])
        self.assertIn("Norway", html)
        self.assertIn('href="https://x"', html)


if __name__ == "__main__":
    unittest.main()
