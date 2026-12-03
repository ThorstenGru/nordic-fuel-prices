import base64
import json
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import corridors as c  # noqa: E402


class Corridors(unittest.TestCase):
    def test_sup_raises_third_decimal(self):
        self.assertEqual(c.sup(2.079), "2.07<sup>9</sup>")
        self.assertEqual(c.sup(1.5), "1.50<sup>0</sup>")
        self.assertEqual(c.sup(2.079, "de"), "2,07<sup>9</sup>")

    def test_polyline6(self):
        pts = c.decode_polyline6("_p~iF~ps|U_ulLnnqC_mqNvxq`@")   # Google's example (precision 5) read as 6: shape only
        self.assertEqual(len(pts), 3)

    def test_line_near(self):
        line = c.Line([[50.0, 8.0], [50.0, 8.01], [50.0, 8.02]])
        self.assertAlmostEqual(line.near(50.0, 8.01)[0], 0, places=3)
        self.assertIsNone(line.near(50.1, 8.01))

    def test_along_km_is_real_distance(self):
        pts = [[50.0, 8.0 + 0.02 * i] for i in range(6)]   # ~1.43 km apart, not 0.5
        line = c.Line(pts)
        self.assertAlmostEqual(line.near(50.0, pts[5][1])[1], c.hav((50.0, 8.0), (50.0, 8.1)), places=3)

    def test_line_near_finds_station_across_lon_cells_at_high_latitude(self):
        line = c.Line([[59.0, 10.0499]])
        lon = 10.0499 + 2.95 / (111.19 * 0.515)   # 2.95 km east at 59N, two lon cells away
        self.assertLess(c.hav((59.0, lon), (59.0, 10.0499)), c.CORRIDOR_KM)
        self.assertIsNotNone(line.near(59.0, lon))

    def test_plan_link_is_the_app_format(self):
        h = c.plan_link("A", (1.0, 2.0), "B", (3.0, 4.0))
        self.assertTrue(h.startswith("/#p1="))
        raw = h[5:]
        d = json.loads(base64.urlsafe_b64decode(raw + "=" * (-len(raw) % 4)))
        self.assertEqual((d["f"]["n"], d["t"]["la"], d["w"], d["k"]), ("A", 3.0, 3, "P"))
        self.assertLess(len(h), 1500)

    def test_eur_price(self):
        self.assertEqual(c.eur_price(2.0, "EUR", {}), 2.0)
        self.assertIsNone(c.eur_price(2.0, "DKK", {}))
        self.assertAlmostEqual(c.eur_price(14.92, "DKK", {"DKK": 7.46}), 2.0)


if __name__ == "__main__":
    unittest.main()
