import os
import sys
import unittest
from datetime import date, datetime, timedelta, timezone

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "tools"))
import tg_alerts as tg  # noqa: E402

TODAY = date(2026, 12, 21)


def st(name, lat, lon, **prices):
    ft = {"diesel": "DIESEL", "p95": "95"}
    return {"name": name, "city": "Gent", "lat": lat, "lon": lon,
            "prices": [{"fuel_type": ft[k], "price": v[0] if isinstance(v, tuple) else v, **({"plausible": False} if isinstance(v, tuple) else {})} for k, v in prices.items()]}


def sub(**kw):
    return {"chat_id": 1, "lat": 51.05, "lon": 3.72, "fuel": "diesel", "radius": 5, "lang": "nl", "base": None, "sent_day": None,
            "since": "2026-12-20", "warned": 0, **kw}


class Cheapest(unittest.TestCase):
    def test_radius_fuel_and_implausible(self):
        S = [st("near", 51.05, 3.73, diesel=2.10), st("cheap-but-far", 51.30, 3.72, diesel=1.80),
             st("junk", 51.05, 3.72, diesel=(1.30,)), st("petrol", 51.05, 3.72, p95=1.60)]
        b = tg.cheapest(S, 51.05, 3.72, "diesel", 5)
        self.assertEqual((b["name"], b["price"]), ("near", 2.10))     # the far one is out of range, the flagged price is ignored, petrol is another fuel
        self.assertIsNone(tg.cheapest(S, 50.0, 4.0, "diesel", 5))      # nothing within range

    def test_prices_far_below_the_national_median_are_not_believed(self):
        S = [st("outlier", 51.05, 3.72, diesel=1.40), st("real", 51.06, 3.72, diesel=2.00)] + [st(f"x{i}", 50.5, 4.0, diesel=2.00) for i in range(8)]
        fl = tg.floors(S)["diesel"]
        self.assertAlmostEqual(fl, 0.85 * 2.00)
        self.assertEqual(tg.cheapest(S, 51.05, 3.72, "diesel", 5, fl)["name"], "real")          # 1.40 is below the floor
        (rows, drop, n), = [tg.run([sub()], S, TODAY, lambda c, t: "ok")]
        self.assertEqual(rows[0]["base"], 2.00)                                                  # run() applies the floor

    def test_tie_goes_to_the_nearest(self):
        S = [st("b", 51.06, 3.72, diesel=2.0), st("a", 51.051, 3.72, diesel=2.0)]
        self.assertEqual(tg.cheapest(S, 51.05, 3.72, "diesel", 5)["name"], "a")


class Decide(unittest.TestCase):
    B = {"price": 2.00}

    def test_first_snapshot_sets_the_base(self):
        self.assertEqual(tg.decide(sub(), self.B, "2026-12-21"), ("first", 2.00))

    def test_drop_of_three_cents_alerts(self):
        self.assertEqual(tg.decide(sub(base=2.03), self.B, "2026-12-21"), ("drop", 2.00))
        self.assertEqual(tg.decide(sub(base=2.029), self.B, "2026-12-21"), (None, 2.029))   # 2.9 cents is not enough

    def test_at_most_one_message_a_day(self):
        self.assertEqual(tg.decide(sub(base=2.10, sent_day="2026-12-21"), self.B, "2026-12-21"), (None, 2.10))

    def test_a_rise_raises_the_base_silently(self):
        self.assertEqual(tg.decide(sub(base=1.90), self.B, "2026-12-21"), (None, 2.00))

    def test_no_data_changes_nothing(self):
        self.assertEqual(tg.decide(sub(base=1.90), None, "2026-12-21"), (None, 1.90))


class Run(unittest.TestCase):
    S = [st("near", 51.05, 3.73, diesel=2.00)]

    def go(self, subs, result="ok", today=TODAY):
        out = []

        def send(c, t):
            out.append((c, t))
            return result
        return tg.run(subs, self.S, today, send), out

    def test_first_then_quiet_then_drop(self):
        (rows, drop, n), out = self.go([sub()])
        self.assertEqual((n, drop), (1, []))
        self.assertEqual(rows, [{"chat_id": 1, "base": 2.0, "sent_day": "2026-12-21", "warned": 0}])
        self.assertIn("EUR 2,00", out[0][1])
        self.assertIn("ANWB", out[0][1])                              # every message says where the price comes from
        (rows, drop, n), out = self.go([sub(base=2.0, sent_day="2026-12-20")])   # same price again: silent, nothing to write
        self.assertEqual((rows, drop, n, out), ([], [], 0, []))
        (rows, drop, n), out = self.go([sub(base=2.05, sent_day="2026-12-20")])
        self.assertEqual(n, 1)
        self.assertIn("5 cent", out[0][1])

    def test_blocked_chat_is_deleted_and_a_hiccup_is_retried(self):
        (rows, drop, n), _ = self.go([sub()], result="gone")
        self.assertEqual((rows, drop, n), ([], [1], 0))
        (rows, drop, n), _ = self.go([sub()], result="retry")
        self.assertEqual((rows, drop, n), ([], [], 0))                # untouched: the first snapshot is tried again next run

    def test_rate_limit_ends_the_run(self):
        (rows, drop, n), out = self.go([sub(chat_id=1), sub(chat_id=2)], result="stop")
        self.assertEqual((rows, drop, n, len(out)), ([], [], 0, 1))

    def test_expiry_warning_once_then_deletion(self):
        (rows, drop, n), out = self.go([sub(since="2026-10-01", base=2.0, sent_day="2026-12-20")])      # 81 days
        self.assertEqual(rows, [{"chat_id": 1, "base": 2.0, "sent_day": "2026-12-20", "warned": 1}])
        self.assertIn("/renew", out[0][1])
        (rows, drop, n), out = self.go([sub(since="2026-10-01", base=2.0, sent_day="2026-12-20", warned=1)])
        self.assertEqual((rows, out), ([], []))                       # already warned: no second note
        (rows, drop, n), out = self.go([sub(since="2026-09-20", warned=1)])                              # 92 days
        self.assertEqual(drop, [1])

    def test_french_and_english_texts(self):
        (_, _, _), out = self.go([sub(lang="fr")])
        self.assertIn("Maintenant", out[0][1])
        (_, _, _), out = self.go([sub(lang="en")])
        self.assertIn("EUR 2.00", out[0][1])
        (_, _, _), out = self.go([sub(lang="xx")])                    # unknown language falls back to Dutch
        self.assertIn("Nu:", out[0][1])


class Fresh(unittest.TestCase):
    NOW = datetime(2026, 12, 21, 12, 0, tzinfo=timezone.utc)

    def meta(self, **kw):
        return {"meta": {"status": "ok", "priced_count": 3000, "fetched_at": (self.NOW - timedelta(hours=1)).isoformat(), **kw}}

    def test_guard(self):
        self.assertIsNone(tg.fresh(self.meta(), self.NOW))
        self.assertIn("stale", tg.fresh(self.meta(status="stale"), self.NOW))
        self.assertIn("priced", tg.fresh(self.meta(priced_count=10), self.NOW))
        self.assertIn("old", tg.fresh(self.meta(fetched_at=(self.NOW - timedelta(hours=9)).isoformat()), self.NOW))
        self.assertEqual(tg.fresh({"meta": {"status": "ok", "priced_count": 3000}}, self.NOW), "no fetched_at")


if __name__ == "__main__":
    unittest.main()
