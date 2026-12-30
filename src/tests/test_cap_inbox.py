import os
import sys
import unittest
from datetime import datetime, timezone

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from cap_import import Cap, add  # noqa: E402
from cap_inbox import main, missing  # noqa: E402

at = lambda d, h=19: datetime(2027, 1, d, h, 30, tzinfo=timezone.utc)   # noqa: E731
P = {"e5": 2050, "e10": 1990, "diesel": 2150}


def store(*days, enabled=True):
    return {"enabled": enabled, "end": "2027-04-30T22:00:00Z",
            "caps": [{"published_on": f"2027-01-{d:02d}", "valid_from": f"2027-01-{d + 1:02d}T11:00:00Z", "regular": P, "motorway": P} for d in days]}


class Alarm(unittest.TestCase):
    def test_when_the_owner_is_told(self):
        self.assertIsNone(missing(store(), at(4)))
        self.assertIn("no new value", missing(store(), at(5)))
        self.assertIsNone(missing(store(5), at(5)))
        self.assertIsNone(missing(store(5, 6, 7, 8), at(9)))            # Saturday
        self.assertIn("no new value", missing(store(5), at(7)))
        self.assertIn("is off", missing(store(5, 6, enabled=False), at(6)))
        self.assertIn("no valid", missing(store(), at(6)))

    def test_only_the_first_clean_value_switches_the_display_on(self):
        cap = lambda d, warn=(), test=False: Cap(at(d).date(), at(d + 1, 11), P, P, test, warn)   # noqa: E731
        for first, on in ((cap(5), True), (cap(5, ("x",)), False), (cap(5, test=True), False)):
            s = {"enabled": False, "caps": []}
            add(s, [first])
            self.assertIs(s["enabled"], on)
        s = {"enabled": False, "caps": []}
        add(s, [cap(5)])
        s["enabled"] = False                                             # emergency switch
        add(s, [cap(6)])
        self.assertIs(s["enabled"], False)

    def test_a_broken_file_fails_the_run(self):
        self.assertEqual(main(["import", __file__]), 1)


if __name__ == "__main__":
    unittest.main()
