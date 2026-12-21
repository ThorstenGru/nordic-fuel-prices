import unittest
from datetime import date

from merge_engine import MergeConfig, SourceResult, merge_sources
from scrapers.belgium import BelgiumScraper, filter_anwb, parse_rate, validate_rate

CSV = '''"Groupe de produits","Produit","Jour","Prix TVA excl.","Difference TVA incl.","Prix TVA incl."
"Essences","Essence 95 RON E5 (€/L)","22DEC26",1.469,,1.777
"Essences","Essence 95 RON E10 (€/L)","22DEC26",1.463,,1.77
"Essences","Essence 98 RON E5 (€/L)","22DEC26",1.524,,1.844
"Gasoil Diesel routier","Diesel B7 (€/L)","22DEC26",1.744,,2.11
"Gasoil Diesel routier","Diesel B30 (€/L)","22DEC26",1.82,,2.202
"Propane","Propane en vrac (à partir de 2000 l) (€/L)","22DEC26",0.72,,0.871
'''


def st(i, **prices):
    ent = [{"fuel_type": ft, "price": p, "currency": "EUR", "unit": "L", "updated_at": None, "octane": {"95": 95, "98": 98}.get(ft), "source": "anwb"} for ft, p in prices.items()]
    return {"id": f"be_{i}", "country": "BE", "name": "X", "brand": "X", "address": "a", "city": "c", "lat": 50.8 + i * 0.01, "lon": 4.3,
            "source": "anwb", "confidence": 0.9, "prices": ent}


class BeCap(unittest.TestCase):
    def test_parse_takes_the_higher_95_and_ignores_other_products(self):
        s = parse_rate(CSV)
        self.assertEqual(s[("95", 95)], (1.777, date(2026, 12, 22)))
        self.assertEqual(s[("DIESEL", None)][0], 2.11)
        self.assertEqual(set(s), {("95", 95), ("98", 98), ("DIESEL", None)})

    def test_validate(self):
        s = parse_rate(CSV)
        self.assertIsNone(validate_rate(s, date(2026, 12, 21)))
        self.assertIn("rate date", validate_rate(s, date(2027, 2, 1)))
        self.assertIn("missing", validate_rate({("95", 95): s[("95", 95)]}, date(2026, 12, 21)))

    def test_only_prices_inside_the_legal_band_survive_and_the_maximum_fills_the_rest(self):
        s = parse_rate(CSV)
        anwb = [st(1, **{"95": 1.69, "DIESEL": 2.05}),     # inside the band: kept
                st(2, **{"95": 1.95, "DIESEL": 1.70}),     # above the maximum / far below it: replaced
                st(3)]                                      # no price: filled
        kept, dropped = filter_anwb(anwb, s)
        self.assertEqual(dropped, 2)

        class B(BelgiumScraper):
            def __init__(self): self.CURRENCY = "EUR"
            def price_entry(self, ft, price, unit="L", updated_at=None, tz=None, octane=None):
                return {"fuel_type": ft, "price": price, "currency": "EUR", "unit": unit, "updated_at": updated_at, "octane": octane}
        merged, _ = merge_sources([SourceResult("anwb", "ANWB", kept, 9, "aggregator", "EUR"), B().build_cap_result(anwb, s)], MergeConfig(country="BE"))
        by = {x["id"]: {(p["fuel_type"], p["price"], p.get("basis")) for p in x["prices"]} for x in merged}
        self.assertIn(("95", 1.69, None), by["be_1"])
        self.assertIn(("DIESEL", 2.05, None), by["be_1"])
        self.assertIn(("95", 1.777, "regulated_max"), by["be_2"])
        self.assertIn(("DIESEL", 2.11, "regulated_max"), by["be_2"])
        self.assertIn(("95", 1.777, "regulated_max"), by["be_3"])
        self.assertEqual(anwb[1]["prices"][0]["price"], 1.95)   # input not mutated


if __name__ == "__main__":
    unittest.main()
