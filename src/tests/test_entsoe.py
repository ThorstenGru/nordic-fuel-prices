import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import entsoe  # noqa: E402


def doc(start, end, res, prices, ns="urn:iec62325.351:tc57wg16:451-3:publicationdocument:7:3"):
    pts = "".join(f"<Point><position>{i}</position><price.amount>{p}</price.amount></Point>" for i, p in prices)
    return (f'<Publication_MarketDocument xmlns="{ns}"><TimeSeries><Period><timeInterval><start>{start}</start><end>{end}</end></timeInterval>'
            f"<resolution>{res}</resolution>{pts}</Period></TimeSeries></Publication_MarketDocument>")


class Parse(unittest.TestCase):
    def test_hourly_day_cet(self):
        # delivery day 2026-12-02 starts 2026-12-01T23:00Z; 24 hours at 50 EUR/MWh = 0.05 EUR/kWh
        r = entsoe.parse_a44(doc("2026-12-01T23:00Z", "2026-12-02T23:00Z", "PT60M", [(i, 50) for i in range(1, 25)]))
        self.assertEqual(list(r), ["2026-12-02"])
        self.assertAlmostEqual(r["2026-12-02"]["mean"], 0.05)
        self.assertEqual(len(r["2026-12-02"]["hourly"]), 24)

    def test_15min_and_gap_fill_and_eet_summer(self):
        # EEST day starts 21:00Z the evening before; 96 slots, slot 2 missing -> repeats slot 1 (10), others 20
        p = [(1, 10)] + [(i, 20) for i in range(3, 97)]
        r = entsoe.parse_a44(doc("2026-07-14T21:00Z", "2026-07-15T21:00Z", "PT15M", p))
        self.assertEqual(list(r), ["2026-07-15"])
        self.assertEqual(len(r["2026-07-15"]["hourly"]), 24)
        self.assertAlmostEqual(r["2026-07-15"]["hourly"][0], (10 + 10 + 20 + 20) / 4 / 1000)

    def test_bad_input_is_dropped(self):
        self.assertEqual(entsoe.parse_a44("not xml"), {})
        self.assertEqual(entsoe.parse_a44(doc("2026-12-01T23:00Z", "2026-12-02T05:00Z", "PT60M", [(i, 50) for i in range(1, 7)])), {})   # 6 h, not a day
        self.assertEqual(entsoe.parse_a44(doc("2026-12-01T23:00Z", "2026-12-02T23:00Z", "PT60M", [(i, 9e6) for i in range(1, 25)])), {})  # absurd price


class Cadence(unittest.TestCase):
    def test_needs_fetch(self):
        from datetime import date
        d = date(2026, 12, 2)
        cur = {"today": {"date": "2026-12-02"}, "tomorrow": {"date": "2026-12-03"}}
        self.assertTrue(entsoe.needs_fetch(None, d, 5))                                          # nothing yet
        self.assertTrue(entsoe.needs_fetch({"today": {"date": "2026-12-01"}}, d, 5))             # yesterday's block
        self.assertFalse(entsoe.needs_fetch({"today": {"date": "2026-12-02"}}, d, 9))            # today, tomorrow not out yet
        self.assertTrue(entsoe.needs_fetch({"today": {"date": "2026-12-02"}}, d, 10))            # time to look for tomorrow
        self.assertFalse(entsoe.needs_fetch(cur, d, 15))                                         # complete: no more requests today


class Fx(unittest.TestCase):
    def test_rate_is_the_previous_publication(self):
        from datetime import date
        r = entsoe.make_rate({"2026-11-27": 10.8, "2026-11-30": 11.0})
        self.assertEqual(r(date(2026, 11, 30)), 10.8)    # the day's own rate does not count
        self.assertEqual(r(date(2026, 12, 1)), 11.0)
        self.assertEqual(r(date(2026, 11, 28)), 10.8)    # weekend: last business day
        self.assertIsNone(r(date(2026, 11, 27)))

    def test_sek_day(self):
        d = entsoe.sek_day({"mean": 0.1, "n": 24, "hourly": [0.1, 0.2]}, 11.0)
        self.assertAlmostEqual(d["mean"], 1.1)
        self.assertEqual(d["hourly"], [1.1, 2.2])


if __name__ == "__main__":
    unittest.main()
