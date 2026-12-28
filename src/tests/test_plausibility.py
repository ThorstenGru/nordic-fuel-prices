import os
import sys
import unittest
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from plausibility import mark_implausible  # noqa: E402


def st(i, **prices):
    return {"id": str(i), "prices": [{"fuel_type": ft, "price": v, "currency": "EUR", "octane": 95 if ft in ("E10", "E5") else None}
                                     for ft, v in prices.items()]}


def crowd(n=60):
    return [st(i, E10=1.80 + (i % 7) * 0.01, DIESEL=1.90 + (i % 5) * 0.01) for i in range(n)]


def st98(i, p95, p98):
    return {"id": str(i), "prices": [
        {"fuel_type": "E10", "price": p95, "octane": 95, "source": "anwb"},
        {"fuel_type": "98", "price": p98, "octane": 98, "source": "anwb"}]}


class Plausibility(unittest.TestCase):
    def test_a_nationwide_jump_is_not_flagged(self):   # Germany, 1 Jan 2027: the filters compare stations with each other, not with yesterday
        S = crowd()
        for s in S:
            for p in s["prices"]:
                p["price"] = round(p["price"] + 0.30, 3)
        self.assertEqual(mark_implausible(S, "EUR"), {})

    def test_octane_order_country_level_slot(self):
        # one source's 98 has no 95 at the same station but sits below the country 95 median
        S = crowd() + [{"id": f"x{i}", "prices": [{"fuel_type": "98", "price": 1.50, "octane": 98, "source": "a"}]}
                       for i in range(25)]
        self.assertEqual(mark_implausible(S, "EUR"), {"octane_order": 25})
        S = crowd() + [{"id": f"x{i}", "prices": [{"fuel_type": "98", "price": 1.95, "octane": 98, "source": "a"}]}
                       for i in range(25)]
        self.assertEqual(mark_implausible(S, "EUR"), {})

    def test_octane_order_flags_stale_95_when_98_newer(self):
        ok = [st98(i, 1.80 + i % 5 * .01, 1.95 + i % 5 * .01) for i in range(30)]
        s = st98(900, 1.95, 1.90)
        s["prices"][0]["updated_at"], s["prices"][1]["updated_at"] = "2026-10-01T00:00:00+00:00", "2026-10-09T00:00:00+00:00"
        mark_implausible(ok + [s], "EUR")
        self.assertEqual([p.get("plausible") for p in s["prices"]], [False, None])

    def test_octane_order_stale_side_with_mixed_timestamp_formats(self):
        ok = [st98(i, 1.80 + i % 5 * .01, 1.95 + i % 5 * .01) for i in range(30)]
        s = st98(900, 1.95, 1.90)   # 95 = 08:00Z (written +02:00, string sorts later), 98 = 09:30Z: the 95 is the stale side
        s["prices"][0]["updated_at"], s["prices"][1]["updated_at"] = "2026-10-09T10:00:00+02:00", "2026-10-09T09:30:00Z"
        mark_implausible(ok + [s], "EUR")
        self.assertEqual([p.get("plausible") for p in s["prices"]], [False, None])

    def test_octane_order_station_and_slot(self):
        ok = [st98(i, 1.80 + i % 5 * .01, 1.95 + i % 5 * .01) for i in range(30)]
        self.assertEqual(mark_implausible(ok + [st98(900, 1.80, 1.70)], "EUR"), {"octane_order": 1})
        bad = [st98(i, 1.80 + i % 5 * .01, 1.80 + i % 5 * .01) for i in range(30)]
        self.assertEqual(mark_implausible(bad, "EUR"), {"octane_order": 30})

    def test_normal_prices_untouched(self):
        S = crowd()
        self.assertEqual(mark_implausible(S, "EUR"), {})
        self.assertTrue(all("plausible" not in p for s in S for p in s["prices"]))

    def test_far_from_median_flagged_not_deleted(self):
        S = crowd() + [st(900, E10=4.49), st(901, E10=0.95)]
        c = mark_implausible(S, "EUR")
        self.assertEqual(S[-2]["prices"][0]["plausible"], False)
        self.assertEqual(S[-1]["prices"][0]["implausible_reason"], "far_from_country")
        self.assertEqual(len(S[-2]["prices"]), 1)           # still there
        self.assertEqual(sum(c.values()), 2)

    def test_absolute_band_for_small_countries(self):
        S = [st(1, E10=5.2)]
        self.assertEqual(mark_implausible(S, "EUR")["outside_eur_band"], 1)

    def test_non_eur_needs_fx(self):
        S = [{"id": "1", "prices": [{"fuel_type": "E10", "price": 25.0, "currency": "SEK", "octane": 95}]}]
        self.assertEqual(mark_implausible(S, "SEK", {}), {})                 # no rate -> no absolute check
        self.assertEqual(mark_implausible(S, "SEK", {"SEK": 11.0}), {})       # 2.27 EUR is fine
        S[0]["prices"][0]["price"] = 90.0
        self.assertEqual(mark_implausible(S, "SEK", {"SEK": 11.0})["outside_eur_band"], 1)

    def test_regulated_max_skips_median_rule(self):
        S = crowd() + [{"id": "r", "prices": [{"fuel_type": "E10", "price": 1.2, "currency": "EUR", "octane": 95, "basis": "regulated_max"}]}]
        mark_implausible(S, "EUR")
        self.assertNotIn("plausible", S[-1]["prices"][0])

    def test_inconsistent_fuels_flags_the_deviating_one(self):
        S = crowd() + [st(500, E10=1.83, DIESEL=2.7)]    # diesel 2.7 vs ~1.9 median; within 1.6x so only the ratio catches it
        mark_implausible(S, "EUR")
        bad = S[-1]["prices"]
        self.assertEqual(bad[1].get("implausible_reason"), "inconsistent_fuels")
        self.assertNotIn("plausible", bad[0])


class StaleLow(unittest.TestCase):
    NOW = datetime(2026, 11, 15, 12, tzinfo=timezone.utc)

    def dated(self, n=80, old=None):
        out = []
        for i in range(n):
            s = st(i, E10=1.95 + (i % 5) * 0.01)
            s["prices"][0]["updated_at"] = (self.NOW - timedelta(days=1)).isoformat()
            out.append(s)
        for j, (price, days) in enumerate(old or []):
            s = st(900 + j, E10=price)
            s["prices"][0]["updated_at"] = (self.NOW - timedelta(days=days)).isoformat()
            out.append(s)
        return out

    def test_low_and_old_is_flagged_low_and_fresh_or_high_and_old_is_not(self):
        S = self.dated(old=[(1.56, 40), (1.56, 2), (2.10, 40), (1.90, 40)])        # low+old, low+fresh, high+old, 3 % below+old
        c = mark_implausible(S, "EUR", now=self.NOW)
        self.assertEqual(c.get("stale_low"), 1)
        flagged = [s["id"] for s in S if s["prices"][0].get("plausible") is False]
        self.assertEqual(flagged, ["900"])
        self.assertEqual(S[-4]["prices"][0]["implausible_reason"], "stale_low")

    def test_a_country_that_is_mostly_old_is_left_alone(self):
        S = self.dated(n=30, old=[(1.60, 30)] * 30)                                # half the prices are old: a slow feed, not an exception
        self.assertNotIn("stale_low", mark_implausible(S, "EUR", now=self.NOW))


if __name__ == "__main__":
    unittest.main()


class OctaneInt(unittest.TestCase):
    """C-5: a label such as "95+" must not raise (it froze a whole country on stale data)."""
    def test_labels(self):
        from plausibility import octane_int
        self.assertEqual([octane_int(x, 95) for x in (None, "", 95, "98", "95+", 95.5, "E5", "RON 100")], [95, 95, 95, 98, 95, 95, 95, 95])
        self.assertEqual(octane_int("x"), 0)

    def test_callers_survive_a_text_octane(self):
        import chain_price, source_gap, data_checks
        p = {"fuel_type": "E5", "octane": "95+", "price": 1.7}
        self.assertEqual(chain_price._bucket(p), "P"); self.assertEqual(source_gap._bucket(p), "p95")
        data_checks._sig({"prices": [p, {"fuel_type": "E5", "octane": 98, "price": 1.8}]})   # mixed str/int sorts
        data_checks.quality_report([{"id": "a", "prices": [p]}])


from plausibility import mark_suspicious  # noqa: E402


def geo(i, price, lat=50.0, lon=8.0, name="X", fuel="DIESEL", src="a"):
    return {"id": str(i), "name": name, "lat": lat, "lon": lon,
            "prices": [{"fuel_type": fuel, "price": price, "currency": "EUR", "source": src}]}


def town(n=30, base=1.90):
    # 30 pumps in a 10 km square, prices 1.90-1.94 (all distinct, so no "repeated price" exemption)
    return [geo(i, round(base + (i % 5) * 0.01 + i * 0.0003, 4), 50.0 + (i % 6) * 0.015, 8.0 + (i // 6) * 0.02) for i in range(n)]


class Suspicious(unittest.TestCase):
    def test_strong_and_mild_and_normal(self):
        S = town() + [geo("hi", 2.60, 50.04, 8.05), geo("mid", 2.45, 50.05, 8.06), geo("ok", 2.00, 50.03, 8.04)]
        c = mark_suspicious(S)
        by = {s["id"]: s["prices"][0] for s in S}
        self.assertEqual((c["strong"], c["mild"]), (1, 1))
        self.assertEqual((by["hi"]["implausible_reason"], by["hi"]["plausible"], by["hi"]["suspicious_pct"]), ("suspicious_strong", False, 35))
        self.assertEqual(by["mid"]["implausible_reason"], "suspicious_mild")
        self.assertNotIn("plausible", by["ok"])

    def test_cluster_is_a_real_price_level(self):
        # three pumps together at +35 % (a motorway stop): not an outlier
        S = town() + [geo(f"h{i}", 2.55 + i * 0.01, 50.04, 8.05 + i * 0.005) for i in range(3)]
        self.assertEqual(mark_suspicious(S), {"mild": 0, "strong": 0})

    def test_repeated_price_is_a_tariff(self):
        S = town() + [geo(f"r{i}", 2.599, 50.0 + i * 0.1, 8.0) for i in range(5)]   # same price, 11 km apart (no cluster)
        self.assertEqual(mark_suspicious(S), {"mild": 0, "strong": 0})

    def test_lone_pump_and_motorway_name_cap_at_mild(self):
        S = town() + [geo("lone", 2.60, 50.80, 8.80), geo("mw", 2.60, 50.04, 8.05, name="ARAL BAT Seeberg West")]
        # "lone" is 90 km away: no neighbours -> unmarked; the motorway pump is strong by size but capped
        c = mark_suspicious(S)
        self.assertEqual(c["strong"], 0)
        self.assertEqual(S[-1]["prices"][0]["implausible_reason"], "suspicious_mild")

    def test_duty_free_and_sparse_and_no_coordinates(self):
        livigno = [geo(f"l{i}", 1.10, 46.54, 10.13 + i * 0.001) for i in range(1)]
        self.assertEqual(mark_suspicious(town(30, 1.90) + livigno)["strong"], 0)
        self.assertEqual(mark_suspicious(town(5) + [geo("x", 3.0)]), {"mild": 0, "strong": 0})   # fewer than 10 neighbours
        nocoord = town() + [{"id": "n", "prices": [{"fuel_type": "DIESEL", "price": 3.0}]}]
        self.assertEqual(mark_suspicious(nocoord), {"mild": 0, "strong": 0})

    def test_other_source_does_not_mark_a_biased_source(self):
        # source b is 15 % lower than a; each is compared with its own source only
        a = [geo(f"a{i}", 2.00 + i * 0.0005, 50.0 + (i % 6) * 0.015, 8.0 + (i // 6) * 0.02, src="a") for i in range(30)]
        b = [geo(f"b{i}", 1.70 + i * 0.0005, 50.0 + (i % 6) * 0.015, 8.001 + (i // 6) * 0.02, src="b") for i in range(30)]
        self.assertEqual(mark_suspicious(a + b), {"mild": 0, "strong": 0})


class SuspiciousStationWide(unittest.TestCase):
    def test_one_fuel_off_is_strong_all_fuels_off_is_capped(self):
        both = lambda i, d, e, la, lo: {"id": i, "name": "X", "lat": la, "lon": lo, "prices": [
            {"fuel_type": "DIESEL", "price": d, "source": "a"}, {"fuel_type": "E10", "price": e, "octane": 95, "source": "a"}]}
        base = [both(f"b{i}", round(1.90 + i * 0.0003, 4), round(1.80 + i * 0.0003, 4), 50.0 + (i % 6) * 0.015, 8.0 + (i // 6) * 0.02) for i in range(30)]
        typo = both("t", 2.60, 1.83, 50.04, 8.05)        # only diesel off
        premium = both("p", 2.60, 2.45, 50.05, 8.06)     # diesel and petrol both off
        mark_suspicious(base + [typo, premium])
        self.assertEqual(typo["prices"][0]["implausible_reason"], "suspicious_strong")
        self.assertEqual(premium["prices"][0]["implausible_reason"], "suspicious_mild")


class SuspiciousAddressHint(unittest.TestCase):
    def test_motorway_word_in_the_address_caps_at_mild(self):
        S = town() + [dict(geo("mw", 2.60, 50.04, 8.05, name="ESSO"), address="Raststaette Hohenlohe Nord")]
        mark_suspicious(S)
        self.assertEqual(S[-1]["prices"][0]["implausible_reason"], "suspicious_mild")
