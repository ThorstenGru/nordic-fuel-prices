import asyncio
import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from scrapers._anwb import ANWBScraper  # noqa: E402
from scrapers.united_kingdom import UnitedKingdomScraper  # noqa: E402


class UkAnwbLabels(unittest.TestCase):
    def test_petrol_slot_is_generic_95_and_98_is_dropped(self):
        def price(ft, v, o=None):
            return {"fuel_type": ft, "price": v, "currency": "GBP", "unit": "L", "updated_at": None,
                    **({"octane": o} if o else {})}
        stub = [{"id": "gb_1", "prices": [price("95", 1.80, 95), price("98", 1.95, 98), price("DIESEL", 1.90)]}]
        with mock.patch.object(ANWBScraper, "fetch_stations", mock.AsyncMock(return_value=stub)):
            out = asyncio.run(UnitedKingdomScraper(None)._fetch_anwb())
        got = {(p["fuel_type"], p.get("octane")) for p in out[0]["prices"]}
        self.assertEqual(got, {("95", 95), ("DIESEL", None)})


class UkAnwbClassify(unittest.TestCase):
    def run_case(self, anwb_price):
        from merge_engine import SourceResult
        from scrapers.united_kingdom import _classify_anwb_petrol
        ret = [{"lat": 51.5 + i * 0.01, "lon": -0.1, "prices": [{"fuel_type": "E10", "price": 1.70},
                                                              {"fuel_type": "E5", "price": 1.87}]} for i in range(40)]
        anwb = [{"lat": s["lat"], "lon": s["lon"], "prices": [{"fuel_type": "95", "price": anwb_price}]} for s in ret]
        return _classify_anwb_petrol(anwb, [SourceResult("asda", "x", ret, 1, "company", "GBP")])

    def test_matches_e5(self):
        self.assertEqual(self.run_case(1.87), "E5")

    def test_matches_e10(self):
        self.assertEqual(self.run_case(1.70), "E10")

    def test_between_is_unknown(self):
        self.assertEqual(self.run_case(1.78), "unknown")


class UkPenceSanity(unittest.TestCase):
    def feed(self, v):
        from datetime import datetime, timedelta, timezone
        d = {"last_updated": datetime.now(timezone.utc).isoformat(),
             "stations": [{"site_id": "1", "brand": "X", "location": {"latitude": 51.5, "longitude": -0.1}, "prices": {"E10": v, "B7": v}}]}
        cutoff = datetime.now(timezone.utc) - timedelta(days=3)
        return UnitedKingdomScraper(None)._retailer_result("Asda", d, cutoff)

    def test_pence_accepted_pounds_rejected(self):
        self.assertTrue(self.feed(145.9).ok)
        r = self.feed(1.459)
        self.assertFalse(r.ok); self.assertEqual(r.stations, [])


if __name__ == "__main__":
    unittest.main()
