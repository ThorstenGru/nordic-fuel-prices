import json
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import hydro  # noqa: E402

LAST = [{"omrType": "EL", "omrnr": 2, "iso_uke": 48, "dato_Id": "2026-11-29", "fyllingsgrad": 0.4788},
        {"omrType": "EL", "omrnr": 1, "iso_uke": 48, "dato_Id": "2026-11-29", "fyllingsgrad": 0.6836},
        {"omrType": "VASS", "omrnr": 2, "iso_uke": 48, "dato_Id": "2026-11-29", "fyllingsgrad": 0.5},     # not a price area
        {"omrType": "EL", "omrnr": 9, "iso_uke": 48, "dato_Id": "2026-11-29", "fyllingsgrad": 0.5}]       # unknown area
MED = [{"omrType": "EL", "omrnr": 2, "iso_uke": 48, "medianFyllingsGrad": 0.7898},
       {"omrType": "EL", "omrnr": 1, "iso_uke": 48, "medianFyllingsGrad": 0.62},
       {"omrType": "EL", "omrnr": 2, "iso_uke": 47, "medianFyllingsGrad": 0.1}]                          # other week: never used


class Hydro(unittest.TestCase):
    def test_build(self):
        o = hydro.build(LAST, MED)
        self.assertEqual(set(o["areas"]), {"NO1", "NO2"})
        self.assertAlmostEqual(o["areas"]["NO2"]["diff"], -0.311, places=3)    # Nov 2026: southern Norway far below normal
        self.assertAlmostEqual(o["areas"]["NO1"]["diff"], 0.0636, places=4)
        self.assertEqual((o["date"], o["week"]), ("2026-11-29", 48))

    def test_junk_gives_none(self):
        self.assertIsNone(hydro.build([], MED))
        self.assertIsNone(hydro.build(LAST, []))                                                         # no median: no anomaly, no file
        self.assertIsNone(hydro.build([{"omrType": "EL", "omrnr": 2, "iso_uke": 48, "dato_Id": "x", "fyllingsgrad": 7}], MED))   # out of range

    def test_fresh(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "hydro.json"
            self.assertFalse(hydro.fresh(p))
            now = datetime.now(timezone.utc)
            p.write_text(json.dumps({"updated": (now - timedelta(hours=3)).strftime("%Y-%m-%dT%H:%M:%SZ")}), encoding="utf-8")
            self.assertTrue(hydro.fresh(p, now))
            p.write_text(json.dumps({"updated": (now - timedelta(hours=13)).strftime("%Y-%m-%dT%H:%M:%SZ")}), encoding="utf-8")
            self.assertFalse(hydro.fresh(p, now))
            p.write_text("{broken", encoding="utf-8")
            self.assertFalse(hydro.fresh(p, now))


if __name__ == "__main__":
    unittest.main()
