import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import motorway  # noqa: E402

AREAS = [(50.0, 10.0, "werratal")]


def st(name="Tankstelle", address="", lat=50.0, lon=10.0, sid="x"):
    return {"id": sid, "name": name, "brand": "", "address": address, "lat": lat, "lon": lon}


class Motorway(unittest.TestCase):
    def test_near_and_named_is_true_near_only_is_unknown(self):
        self.assertTrue(motorway.classify(st(address="BAB A4 Nord"), AREAS))
        self.assertTrue(motorway.classify(st(name="Shell Werratal"), AREAS))
        self.assertIsNone(motorway.classify(st(address="Hauptstr. 1"), AREAS))
        self.assertIsNone(motorway.classify(st(address="BAB A4", lat=50.01), AREAS))      # 1.1 km away

    def test_autohof_is_false_and_override_wins(self):
        self.assertFalse(motorway.classify(st(name="Aral Autohof", address="A4"), AREAS))
        out = motorway.flag([st(address="A4", sid="a"), st(sid="b")], AREAS, {"a": False, "b": True})
        self.assertEqual([s["motorway"] for s in out], [False, True])

    def test_unknown_has_no_key(self):
        self.assertNotIn("motorway", motorway.flag([st()], AREAS, {})[0])

    def test_seed_file_loads(self):
        self.assertEqual(len(motorway.load_areas()), 428)


if __name__ == "__main__":
    unittest.main()
