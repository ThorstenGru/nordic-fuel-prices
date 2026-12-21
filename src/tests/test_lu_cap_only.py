import unittest

from merge_engine import MergeConfig, SourceResult, merge_sources
from scrapers.luxembourg import LuxembourgScraper, strip_prices


def anwb_station(i, p95):
    return {"id": f"lu_{i}", "country": "LU", "name": "X", "brand": "X", "address": "a", "city": "c", "lat": 49.6 + i * 0.01, "lon": 6.1,
            "source": "anwb", "confidence": 0.9, "prices": [{"fuel_type": "95", "price": p95, "currency": "EUR", "unit": "L", "updated_at": None, "octane": 95, "source": "anwb"}]}


class LuCapOnly(unittest.TestCase):
    def test_anwb_prices_are_replaced_by_the_legal_maximum(self):
        class S(LuxembourgScraper):
            def __init__(self): self.CURRENCY = "EUR"
            def price_entry(self, ft, price, unit="L", updated_at=None, tz=None, octane=None):
                return {"fuel_type": ft, "price": price, "currency": "EUR", "unit": unit, "updated_at": updated_at, "octane": octane}
        anwb = [anwb_station(1, 1.698), anwb_station(2, 1.31)]   # one above the legal maximum, one far below
        cap = {"series": {("95", 95): (1.558, __import__("datetime").date(2026, 12, 16))}}
        merged, _ = merge_sources([SourceResult("anwb", "ANWB", strip_prices(anwb), 9, "aggregator", "EUR"), S().build_cap_result(anwb, cap)], MergeConfig(country="LU"))
        prices = [(p["price"], p.get("basis")) for st in merged for p in st["prices"]]
        self.assertEqual(sorted(prices), [(1.558, "regulated_max")] * 2)
        self.assertEqual(anwb[0]["prices"][0]["price"], 1.698)   # input not mutated


if __name__ == "__main__":
    unittest.main()
