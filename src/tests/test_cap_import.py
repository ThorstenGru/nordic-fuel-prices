import json
import os
import sys
import unittest
from datetime import datetime
from pathlib import Path

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from cap_import import BERLIN, STORE, add, below_mills, cap_at, parse, status  # noqa: E402

SAMPLE = (Path(__file__).parent / "fixtures" / "mtsk-cap-sample.csv").read_bytes()   # official test package of 28 Dec 2026
HEAD = SAMPLE.decode("utf-8-sig").splitlines()[0]
END = datetime(2027, 5, 1, tzinfo=BERLIN)
R1 = "2027-01-05,2027-01-06T12:00:00+01:00,2.05,2.00,2.25,2.40,2.35,2.60"
R2 = "2027-01-06,2027-01-07T12:00:00+01:00,2.06,2.01,2.26,2.41,2.36,2.61"


def feed(*rows):
    return "\r\n".join([HEAD, *rows, ""]).encode()


def at(*a):
    return datetime(2027, *a, tzinfo=BERLIN)


class CapImport(unittest.TestCase):
    def test_official_sample_is_test_data_and_never_stored(self):
        caps, store = parse(SAMPLE), {"caps": []}
        self.assertTrue(caps[0].is_test)
        self.assertIsNone(cap_at(caps, at(1, 10), END))
        self.assertEqual((add(store, caps), store["caps"]), (0, []))

    def test_switch_at_noon_and_end(self):
        caps = parse(feed(R1)) + parse(feed(R2))
        self.assertIsNone(cap_at(caps, at(1, 6, 11, 59), END))
        self.assertEqual(cap_at(caps, at(1, 6, 12), END).regular["e5"], 2050)
        self.assertEqual(cap_at(caps, at(1, 7, 11, 59), END).regular["e5"], 2050)
        self.assertEqual(cap_at(caps, at(1, 7, 12), END).regular["e5"], 2060)
        self.assertIsNone(cap_at(caps, at(5, 1), END))

    def test_summer_time_and_warning(self):
        c = parse(feed("2027-03-30,2027-03-31T12:00:00+02:00,2.05,2.00,2.25,2.41,2.35,2.60"))[0]
        self.assertEqual((c.valid_from.hour, c.warnings), (10, ("Autobahnaufschlag nicht 35 ct",)))

    def test_rejects(self):
        for raw in (b"", HEAD.encode(), b"<html>Fehler</html>", feed(R1.replace("2.00", "")), feed(R1.replace("+01:00", "")), feed(R1.replace("2.05", "205")),
                    feed(R1.replace("2.05", "x")), feed(R1.replace("2.40", "0.01")), feed(R1.replace("2.40", "9.99")),
                    feed(R1).replace(b"hoechstpreis_e10", b"preis_e10")):
            with self.subTest(raw=raw[-60:]), self.assertRaises(ValueError):
                parse(raw)

    def test_store_keeps_versions_and_stops_big_jumps(self):
        store = {"caps": []}
        self.assertEqual([add(store, parse(feed(R1))), add(store, parse(feed(R1))), add(store, parse(feed(R2)))], [1, 0, 1])
        big = parse(feed("2027-01-07,2027-01-08T12:00:00+01:00,2.32,2.01,2.26,2.67,2.36,2.61"))
        with self.assertRaises(ValueError):
            add(store, big)
        self.assertEqual(add(store, big, accept_jump=True), 1)

    def test_status(self):
        for price, motorway, want in ((1979, False, "within"), (1980, False, "within"), (1989, False, "above"), (2330, True, "within"),
                                      (2339, True, "above"), (2100, None, "unknown"), (2339, None, "above")):
            self.assertEqual(status(price, 1980, 2330, motorway), want)

    def test_distance_uses_the_cap_valid_when_read(self):
        store = {"enabled": True, "end": "2027-04-30T22:00:00Z", "caps": []}
        add(store, parse(feed(R1)))
        row = {"fuel_type": "E5", "price": 1.93, "checked_at": "2027-01-06T12:30:00+00:00"}
        self.assertEqual(below_mills(store, {}, row), 120)
        self.assertEqual(below_mills(store, {"motorway": True}, dict(row, price=2.33)), 70)
        for bad in (dict(row, price=2.06), dict(row, fuel_type="98"), dict(row, checked_at=None), dict(row, checked_at="2027-01-06T10:00:00+00:00")):
            self.assertIsNone(below_mills(store, {}, bad))
        self.assertIsNone(below_mills({**store, "enabled": False}, {}, row))

    def test_published_file_has_no_test_data(self):
        store = json.loads(STORE.read_text(encoding="utf-8"))
        self.assertFalse([c for c in store["caps"] if not "2027-01-06" <= c["valid_from"][:10] <= "2027-12-31"])


if __name__ == "__main__":
    unittest.main()
