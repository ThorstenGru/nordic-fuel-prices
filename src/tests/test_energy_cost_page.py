import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import energy_cost_page as page  # noqa: E402


class Page(unittest.TestCase):
    def test_official_values_add_up_and_are_dated(self):
        import json
        doc = json.loads(page.DATA.read_text(encoding="utf-8"))
        for g in doc["groups"]:
            for r in g["rows"]:
                self.assertAlmostEqual(r["use"] * r["price"], r["cost"], delta=0.02, msg=r["fuel"])
        html = page.body()
        self.assertIn(doc["period"], html)
        self.assertIn("12,27 €", html)


if __name__ == "__main__":
    unittest.main()
