import json
import unittest
from pathlib import Path

PATH = Path(__file__).resolve().parents[2] / "web" / "vehicles.json"
# PHEV list: 10 ranked (Europe 2025) + 10 candidates without a published rank.
# 2026-11-26: only manufacturer documents and open-ev-data; every aggregator entry was removed (their terms forbid copying).
# petrol/diesel stay empty (the EEA file covers them), the old PHEV top-20 is replaced by sourced entries.
EXPECTED = {"petrol": 0, "diesel": 0, "phev": 4, "ev": 18, "profiles": 6}
FIELDS = {"id", "make", "model", "variant", "type", "hybrid", "rank", "tank_l", "cons_l100",
          "battery_kwh", "range_km", "ev_kwh100", "ac_kw", "dc_kw", "kwh_basis", "hold_pct", "confidence", "source", "notes"}


class VehiclesJson(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d = json.loads(PATH.read_text(encoding="utf-8"))

    def test_shape(self):
        self.assertEqual(self.d["version"], 1)
        self.assertEqual(set(self.d["categories"]), set(EXPECTED))
        for e in [v for l in self.d["categories"].values() for v in l] + self.d["hyundai"]:
            self.assertEqual(set(e), FIELDS, e["id"])
            self.assertIn(e["confidence"], ("high", "medium", "low"), e["id"])

    def test_counts(self):
        for c, n in EXPECTED.items():
            self.assertEqual(len(self.d["categories"][c]), n, c)
        self.assertTrue(all(v["make"] == "Hyundai" for v in self.d["hyundai"]))

    def test_ids_unique_and_shared_identical(self):
        for l in list(self.d["categories"].values()) + [self.d["hyundai"]]:
            ids = [v["id"] for v in l]
            self.assertEqual(len(ids), len(set(ids)))
        byid = {v["id"]: v for l in self.d["categories"].values() for v in l}
        for h in self.d["hyundai"]:
            if h["id"] in byid:
                self.assertEqual(byid[h["id"]], h)

    def test_ranked_order(self):
        for l in self.d["categories"].values():
            r = [v["rank"] for v in l if v["rank"] is not None]
            self.assertEqual(r, sorted(r))

    def test_phev_nulls_flagged_low(self):
        for v in self.d["categories"]["phev"]:
            if v["battery_kwh"] is None or v["range_km"] is None:
                self.assertEqual(v["confidence"], "low", v["id"])

    def test_no_aggregator_sources(self):
        banned = ("auto-data.net", "cars-data.com", "ultimatespecs.com", "adac.de", "autotijd.be", "carsart.net", "arenaev.com", "ev-database.org")
        for e in [v for l in self.d["categories"].values() for v in l] + self.d["hyundai"]:
            self.assertFalse(any(b in e["source"] for b in banned), e["id"])

    def test_ev_have_numbers_and_basis(self):
        for v in self.d["categories"]["ev"]:
            self.assertEqual(v["type"], "ev", v["id"])
            for f in ("battery_kwh", "range_km", "ev_kwh100"):
                self.assertGreater(v[f], 0, v["id"] + f)
            self.assertIn(v["kwh_basis"], ("wall", "battery"), v["id"])

    def test_phev_cons_is_petrol_only(self):
        for v in self.d["categories"]["phev"] + [h for h in self.d["hyundai"] if h["type"] == "phev"]:
            if v["cons_l100"] is not None:
                self.assertGreaterEqual(v["cons_l100"], 3.5, v["id"])


if __name__ == "__main__":
    unittest.main()
