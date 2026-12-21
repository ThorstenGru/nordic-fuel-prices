import unittest

from scrapers.sweden import apply_ref, se_ref

WOB = {"dates": ["2026-11-30", "2026-12-07"], "c": {"SE": {"p": [1.324, 1.624], "d": [1.8, 1.958]}}}


class Ref(unittest.TestCase):
    def test_bulletin_x_rate_and_only_tax_steps_after_the_bulletin_date(self):
        self.assertEqual(se_ref(WOB, 11.283, "2026-12-21"), (18.32, "2026-12-07"))   # 2026-12-01 step is already in the 12-07 average
        self.assertEqual(se_ref(WOB, 11.283, "2027-01-02"), (18.45, "2026-12-07"))   # +0.125 from 2027-01-01

    def test_diesel_has_no_tax_step(self):
        self.assertEqual(se_ref(WOB, 11.283, "2027-01-02", "d"), (22.09, "2026-12-07"))

    def test_missing_or_bad_input_gives_none(self):
        for wob, rate in ((None, 11.0), ({}, 11.0), ({"dates": [], "c": {"SE": {"p": []}}}, 11.0), (WOB, 0)):
            self.assertIsNone(se_ref(wob, rate, "2026-12-21"))

    def test_replaces_anwb_95_and_diesel_drops_anwb_98_and_keeps_other_sources(self):
        def pr(ft, src, price): return {"fuel_type": ft, "source": src, "price": price, "updated_at": None}
        st = [{"prices": [pr("95", "anwb", 16.57), pr("DIESEL", "anwb", 25.0), pr("98", "anwb", 16.9), pr("CNG", "anwb", 29.0),
                          pr("E10", "bensinpriser", 18.0), pr("DIESEL", "bensinpriser", 22.4)]}]
        n = apply_ref(st, {"95": (18.32, "2026-12-07"), "DIESEL": (22.09, "2026-12-07")})
        self.assertEqual(n, 3)
        got = [(p["fuel_type"], p["source"], p["price"]) for p in st[0]["prices"]]
        self.assertEqual(got, [("95", "eu_oil_bulletin", 18.32), ("DIESEL", "eu_oil_bulletin", 22.09), ("CNG", "anwb", 29.0),
                               ("E10", "bensinpriser", 18.0), ("DIESEL", "bensinpriser", 22.4)])


if __name__ == "__main__":
    unittest.main()
