import unittest

from scrapers.sweden import apply_petrol_ref, se_petrol_ref

WOB = {"dates": ["2026-11-30", "2026-12-07"], "c": {"SE": {"p": [1.324, 1.624]}}}


class PetrolRef(unittest.TestCase):
    def test_bulletin_x_rate_and_only_tax_steps_after_the_bulletin_date(self):
        self.assertEqual(se_petrol_ref(WOB, 11.283, "2026-12-21"), (18.32, "2026-12-07"))   # 2026-12-01 step is already in the 12-07 average
        self.assertEqual(se_petrol_ref(WOB, 11.283, "2027-01-02"), (18.45, "2026-12-07"))   # +0.125 from 2027-01-01

    def test_missing_or_bad_input_gives_none(self):
        for wob, rate in ((None, 11.0), ({}, 11.0), ({"dates": [], "c": {"SE": {"p": []}}}, 11.0), (WOB, 0)):
            self.assertIsNone(se_petrol_ref(wob, rate, "2026-12-21"))

    def test_replaces_only_anwb_95(self):
        st = [{"prices": [{"fuel_type": "95", "source": "anwb", "price": 16.57, "updated_at": None},
                          {"fuel_type": "DIESEL", "source": "anwb", "price": 25.0, "updated_at": None},
                          {"fuel_type": "95", "source": "bensinpriser", "price": 19.0, "updated_at": "x"}]}]
        self.assertEqual(apply_petrol_ref(st, (18.32, "2026-12-07")), 1)
        p = st[0]["prices"]
        self.assertEqual((p[0]["price"], p[0]["source"], p[0]["updated_at"][:10]), (18.32, "eu_oil_bulletin", "2026-12-07"))
        self.assertEqual((p[1]["price"], p[2]["price"]), (25.0, 19.0))


if __name__ == "__main__":
    unittest.main()
