import asyncio
import os
import sys
import unittest
from datetime import datetime, timezone
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from data_checks import quality_report, track_changes  # noqa: E402
from scrapers import germany  # noqa: E402
from scrapers.germany import GermanyScraper, GRID, RURAL, _DEAnwb, _cover_circles, accuracy_summary, accuracy_update, parse_tk_stations, RISKY_MIN_STATIONS  # noqa: E402


class FakeResp:
    def __init__(self, status, body):
        self.status, self.body = status, body

    async def __aenter__(self):
        return self

    async def __aexit__(self, *a):
        return False

    async def json(self, content_type=None):
        return self.body


class FakeSession:
    """Scripted GET: `script` is a list of (status, body) consumed in order; last one repeats."""

    def __init__(self, script=None):
        self.calls = []
        self.script = script or [(200, {"ok": True, "stations": []})]

    def get(self, url, params=None, timeout=None):
        self.calls.append((url, dict(params or {})))
        i = min(len(self.calls) - 1, len(self.script) - 1)
        return FakeResp(*self.script[i])


class FakeTime:
    def __init__(self, wall=0.0):
        self.now, self.wall, self.sleeps = 0.0, wall, []

    def clock(self):
        return self.now

    async def sleep(self, s):
        self.sleeps.append(s)
        self.now += s


def anwb_station(i, lat, lon, p95=1.859, diesel=1.759, p98=None):
    prices = [{"fuel_type": "95", "price": p95, "currency": "EUR", "unit": "L", "updated_at": None, "octane": 95},
              {"fuel_type": "DIESEL", "price": diesel, "currency": "EUR", "unit": "L", "updated_at": None}]
    if p98:
        prices.append({"fuel_type": "98", "price": p98, "currency": "EUR", "unit": "L", "updated_at": None, "octane": 98})
    return {"id": f"de_{i}", "country": "DE", "name": f"A{i}", "brand": "Aral", "address": "", "city": "",
            "lat": lat, "lon": lon, "source": "anwb.nl (ANWB POI API)", "confidence": 0.85, "grade": "C",
            "prices": prices}


def tk_body(*rows):
    return {"ok": True, "stations": [dict(id=f"tk{i}", lat=r[0], lng=r[1], brand="ARAL", name="N", street="S",
                                          houseNumber="1", place="P", e5=r[2], e10=r[3], diesel=r[4])
                                     for i, r in enumerate(rows)]}


def make(mode, session, ft=None, key="k", **attrs):
    with mock.patch.dict(os.environ, {"TANKERKOENIG_MODE": mode, "TANKERKOENIG_API_KEY": key}, clear=False):
        sc = GermanyScraper(session)
    ft = ft or FakeTime()
    sc._sleep, sc._clock, sc._wall = ft.sleep, ft.clock, lambda: ft.wall
    sc.acc_path = None   # tests never write data/de_accuracy.json
    sc.state_path = None  # ... nor data/de_tk_state.json
    for k, v in attrs.items():
        setattr(sc, k, v)
    return sc, ft


def run(sc, baseline):
    with mock.patch.object(_DEAnwb, "fetch_stations", mock.AsyncMock(return_value=baseline)):
        return asyncio.run(sc.fetch_stations())


class Off(unittest.TestCase):
    def test_off_makes_no_requests_even_with_key(self):
        s = FakeSession()
        sc, _ = make("off", s)
        out = run(sc, [anwb_station(1, 52.5, 13.4)])
        self.assertEqual(s.calls, [])
        self.assertEqual(out[0]["prices"][0]["fuel_type"], "95")
        self.assertEqual(sc.GRADE, "C")

    def test_default_and_unknown_mode_are_off(self):
        with mock.patch.dict(os.environ, {"TANKERKOENIG_API_KEY": "k"}, clear=False):
            os.environ.pop("TANKERKOENIG_MODE", None)
            self.assertEqual(GermanyScraper(None).mode, "off")
        sc, _ = make("bogus", FakeSession())
        self.assertEqual(sc.mode, "off")


class TestMode(unittest.TestCase):
    def test_spacing_cap_and_partial_labelling(self):
        s = FakeSession([(200, tk_body((52.5, 13.4, 1.90, 1.85, 1.75)))])
        sc, ft = make("test", s)
        out = run(sc, [anwb_station(1, 52.5, 13.4), anwb_station(2, 50.0, 8.0)])
        self.assertEqual(len(s.calls), 5)                       # capped at 5 circles
        self.assertEqual(len(ft.sleeps), 4)
        self.assertTrue(all(x >= 62 for x in ft.sleeps))        # >= 62 s between requests
        self.assertEqual(sc.GRADE, "C")                         # never claims full MTS-K coverage
        self.assertIn("partial", sc.SOURCE)
        self.assertEqual(out[0]["grade"], "A")
        self.assertEqual(out[1]["grade"], "C")                  # unmatched stays ANWB
        self.assertEqual(len(out), 2)                           # no extras in test mode
        self.assertEqual({p["fuel_type"] for p in out[0]["prices"]}, {"E5", "E10", "DIESEL"})

    def test_spacing_counts_from_end_of_previous_request_not_start(self):
        s = FakeSession()
        sc, ft = make("test", s)
        orig = s.get

        def slow_get(*a, **k):
            ft.now += 10                                         # a request takes 10 s
            return orig(*a, **k)
        s.get = slow_get
        run(sc, [anwb_station(1, 52.5, 13.4)])
        self.assertTrue(all(abs(x - 62) < 1e-6 for x in ft.sleeps))   # full gap after the 10 s request ended

    def test_rotation_by_age_metro_first_then_country_side(self):
        state, seen, rural_runs = {}, [], 0
        for slot in range(30):
            sc, _ = make("test", FakeSession(), ft=FakeTime(wall=slot * 1800 + 5))
            sc._state = state                                            # the state file carried from run to run
            c5 = sc._circles([])
            self.assertEqual(len(c5), 5)
            if slot == 0:
                self.assertTrue(all(c in GRID for c in c5))              # nothing read yet: the cities go first
            for c in c5:
                state.setdefault("circles", {})[sc._ckey(c)] = sc._wall()
            rural_runs += sum(1 for c in c5 if c in RURAL)
            seen += c5
        self.assertEqual(set(seen), set(GRID) | set(RURAL))              # everything is visited within 15 h
        self.assertGreater(rural_runs, 0)
        # steady state: a metro circle is read about twice as often as a country-side one
        n_m = sum(1 for c in seen if c in GRID) / len(GRID)
        n_r = sum(1 for c in seen if c in RURAL) / len(RURAL)
        self.assertGreater(n_m, n_r)

    def test_failed_circle_keeps_its_age(self):
        s = FakeSession([(500, {})])
        sc, _ = make("test", s)
        run(sc, [anwb_station(1, 52.5, 13.4)])
        self.assertEqual(sc._state.get("circles", {}), {})                # a circle that errored is tried again first

    def test_recent_readings_are_carried_and_expire(self):
        body = tk_body((52.5, 13.4, 1.90, 1.85, 1.75))
        s = FakeSession([(200, body)])
        sc, ft = make("test", s, ft=FakeTime(wall=1_800_000_000))
        out = run(sc, [anwb_station(1, 52.5, 13.4)])
        first = out[0]["prices"][0]["checked_at"]
        saved = {"readings": sc._state["readings"], "circles": sc._state["circles"]}
        # 3 h later this station is not in any circle read: the saved reading is used, with its ORIGINAL time
        s2 = FakeSession([(200, {"ok": True, "stations": []})])
        sc2, _ = make("test", s2, ft=FakeTime(wall=1_800_000_000 + 3 * 3600))
        sc2.state_path = None
        with mock.patch.object(GermanyScraper, "_load_state", return_value=saved):
            out2 = run(sc2, [anwb_station(1, 52.5, 13.4)])
        self.assertEqual(out2[0]["grade"], "A")
        self.assertEqual(out2[0]["prices"][0]["checked_at"], first)
        self.assertEqual(sc2.tk_info["carried"], 1)
        # 9 h later a metro reading is too old and the station falls back to ANWB
        sc3, _ = make("test", FakeSession([(200, {"ok": True, "stations": []})]), ft=FakeTime(wall=1_800_000_000 + 9 * 3600))
        with mock.patch.object(GermanyScraper, "_load_state", return_value=saved):
            out3 = run(sc3, [anwb_station(1, 52.5, 13.4)])
        self.assertEqual(out3[0]["grade"], "C")

    def test_readings_from_before_the_tax_cut_ended_are_dropped(self):
        cut = datetime(2026, 12, 31, 23, tzinfo=timezone.utc).timestamp()
        for read, now, carried in ((cut - 3600, cut - 1, 1), (cut - 3600, cut, 0), (cut, cut + 3600, 1)):
            sc, _ = make("test", FakeSession([]), ft=FakeTime(wall=now))
            sc._state = {"readings": {"a": {"prices": [{"checked_at": datetime.fromtimestamp(read, timezone.utc).isoformat()}]}}}
            self.assertEqual(sc._carry({}), carried)

    def test_carried_readings_do_not_feed_the_accuracy_meter(self):
        t = parse_tk_stations(tk_body((52.5, 13.4, 1.90, 1.85, 1.75)), lambda ft, v, u, octane=None: {"fuel_type": ft, "price": v, "currency": "EUR", "unit": u, "updated_at": None, "octane": octane})
        t[0]["_carried"] = True
        acc = []
        GermanyScraper._merge([anwb_station(1, 52.5, 13.4)], t, acc=acc)
        self.assertEqual(acc, [])

    def test_aborts_on_first_503_without_retry(self):
        for code in (503, 429):
            s = FakeSession([(200, tk_body((52.5, 13.4, 1.90, 1.85, 1.75))), (code, {})])
            sc, _ = make("test", s)
            out = run(sc, [anwb_station(1, 52.5, 13.4)])
            self.assertEqual(len(s.calls), 2)                    # 1 ok, 1 refused, then nothing
            self.assertEqual(sc.tk_info["aborted"], f"HTTP {code}")
            self.assertEqual(out[0]["grade"], "A")               # data from before the abort is kept
            self.assertTrue(sc.merge_report["failed_sources"])

    def test_time_budget_stops_before_overrun(self):
        s = FakeSession()
        sc, ft = make("test", s, budget_s=200)
        run(sc, [anwb_station(1, 52.5, 13.4)])
        self.assertLess(len(s.calls), 5)
        self.assertEqual(sc.tk_info["stopped"], "time budget")
        self.assertLessEqual(ft.now, 200)

    def test_budget_respects_scraper_timeout(self):
        s = FakeSession()
        sc, _ = make("test", s, scraper_timeout_s=100)           # 100 - 90 < 30: skip, keep ANWB
        out = run(sc, [anwb_station(1, 52.5, 13.4)])
        self.assertEqual(s.calls, [])
        self.assertEqual(len(out), 1)


class Commercial(unittest.TestCase):
    def test_max_req_and_no_throttle(self):
        s = FakeSession([(200, tk_body((52.5, 13.4, 1.90, 1.85, 1.75)))])
        base = [anwb_station(i, 47.5 + i * 0.3, 8 + i * 0.4) for i in range(20)]
        sc, ft = make("commercial", s, max_req=7)
        run(sc, base)
        self.assertEqual(len(s.calls), 7)
        self.assertEqual(ft.sleeps, [])
        self.assertEqual(sc.tk_info["stopped"], "request budget")

    def test_abort_on_503(self):
        s = FakeSession([(503, {})])
        base = [anwb_station(i, 47.5 + i * 0.3, 8 + i * 0.4) for i in range(20)]
        sc, _ = make("commercial", s, concurrency=1)
        run(sc, base)
        self.assertEqual(len(s.calls), 1)
        self.assertEqual(sc.tk_info["aborted"], "HTTP 503")

    def test_base_url_radius_extras_and_grade(self):
        s = FakeSession([(200, tk_body((52.5, 13.4, 1.90, 1.85, 1.75), (50.0, 8.0, 1.9, 1.8, 1.7)))])
        sc, _ = make("commercial", s, max_req=1, radius_km=40, base_url="https://example.test/api")
        out = run(sc, [anwb_station(1, 52.5, 13.4)])
        self.assertEqual(s.calls[0][0], "https://example.test/api/list.php")
        self.assertEqual(s.calls[0][1]["rad"], 40)
        self.assertEqual(len(out), 2)                            # extra MTS-K station added
        self.assertEqual(sc.GRADE, "C")                          # only 2 stations: no full-coverage claim
        sc._label(12000)
        self.assertEqual(sc.GRADE, "A")

    def test_cover_circles_footprint_and_order(self):
        pts = [{"lat": 52.5 + i * 0.01, "lon": 13.4} for i in range(30)] + [{"lat": 48.1, "lon": 11.6}]
        c = _cover_circles(pts, 25)
        self.assertGreaterEqual(len(c), 2)
        self.assertLess(abs(c[0][0] - 52.6), 0.5)                # densest first
        self.assertEqual(_cover_circles([], 25), [])


class ParseAndMerge(unittest.TestCase):
    def test_parse_fields(self):
        sc, _ = make("test", None)
        st = parse_tk_stations(tk_body((52.5, 13.4, 1.9, False, 1.7)), sc.price_entry)[0]
        self.assertEqual(st["id"], "de_tk_tk0")
        self.assertEqual(st["source"], "tankerkoenig.de (MTS-K)")
        self.assertEqual(st["address"], "S 1")
        self.assertEqual({p["fuel_type"] for p in st["prices"]}, {"E5", "DIESEL"})   # closed fuel (False) skipped
        self.assertEqual(st["lng" if "lng" in st else "lon"], 13.4)

    def test_alt_reading_kept_and_98_retained(self):
        base = [anwb_station(1, 52.5, 13.4, p95=1.80, diesel=1.759, p98=2.05)]
        tk = parse_tk_stations(tk_body((52.5, 13.4, 1.95, 1.85, 1.759)), make("test", None)[0].price_entry)
        out = GermanyScraper._merge(base, tk, add_extras=False)
        by = {p["fuel_type"]: p for p in out[0]["prices"]}
        self.assertEqual(set(by), {"E5", "E10", "DIESEL", "98"})
        self.assertEqual(by["E10"]["alt"][0], {"price": 1.80, "source": "anwb", "updated_at": None})  # 2.8 % apart
        self.assertNotIn("alt", by["DIESEL"])                    # identical
        self.assertNotIn("alt", by["E5"])
        self.assertEqual(by["98"]["source"], "anwb")
        self.assertEqual(out[0]["id"], "de_1")                   # id kept for the 48 h tracker

    def test_distinct_e5_e10_activate_e10_gt_e5_check_and_tracker(self):
        sts = []
        for i in range(40):
            sts.append(anwb_station(i, 50 + i * 0.01, 8))
        tk = parse_tk_stations(tk_body(*[(50 + i * 0.01, 8, 1.90, 1.95 if i < 4 else 1.85, 1.7) for i in range(40)]),
                               make("test", None)[0].price_entry)
        GermanyScraper._merge(sts, tk)
        rep = quality_report(sts)
        self.assertEqual(rep["e10_gt_e5"], {"n": 40, "pct": 10.0})
        # tracker: stable after the one-off signature change at upgrade, flagged after 48 h
        track_changes(sts, None, 1000)
        again = [dict(s) for s in sts]
        track_changes(again, sts, 1000 + 49 * 60)
        self.assertTrue(all(s.get("ps") == 1 for s in again))


class Baseline(unittest.TestCase):
    def test_anwb_survives_tankerkoenig_failure(self):
        class Boom(FakeSession):
            def get(self, *a, **k):
                raise RuntimeError("down apikey=SECRET123")
        sc, _ = make("test", Boom(), key="SECRET123")
        base = [anwb_station(1, 52.5, 13.4)]
        out = run(sc, base)
        self.assertEqual(out, base)
        self.assertEqual(out[0]["prices"][0]["fuel_type"], "95")
        self.assertEqual(sc.GRADE, "C")

    def test_merge_exception_keeps_baseline(self):
        sc, _ = make("test", FakeSession([(200, tk_body((52.5, 13.4, 1.9, 1.85, 1.7)))]))
        with mock.patch.object(GermanyScraper, "_merge", side_effect=ValueError("x")):
            out = run(sc, [anwb_station(1, 52.5, 13.4)])
        self.assertEqual(len(out), 1)

    def test_key_not_logged(self):
        self.assertNotIn("SECRET", GermanyScraper._scrub("GET https://x/list.php?lat=1&apikey=SECRET&rad=2"))

    def test_missing_key_makes_no_requests(self):
        s = FakeSession()
        sc, _ = make("commercial", s, key="")
        run(sc, [anwb_station(1, 52.5, 13.4)])
        self.assertEqual(s.calls, [])


class AccuracyMeter(unittest.TestCase):
    def test_histograms_summary_and_pruning(self):
        store = {}
        pairs = [("petrol", "metro", "ESSO", 0.0, i) for i in range(6)] + [("petrol", "rural", "ESSO", 1.0, 10), ("diesel", "rural", "ARAL", -2.0, 11),
                                                                            ("diesel", "metro", "ARAL", 12.0, 12), ("diesel", "metro", "ARAL", 0.4, 13)]
        accuracy_update(store, pairs, "2026-11-11")
        accuracy_update(store, pairs, "2026-11-11")             # the same stations read again later the same day: not new evidence
        self.assertEqual(accuracy_summary(store)["n"], 10)
        sm = accuracy_summary(store)
        self.assertEqual(sm["n"], 10)
        self.assertEqual(sm["within_1ct_pct"], 80.0)         # 6 zeros + 0.4 + 1.0 within 1 ct; -2 and 12 are not
        self.assertEqual(sm["bias_median_ct"], 0.0)
        self.assertIn("80.0%", sm["line"])
        self.assertEqual(sm["by"]["petrol|rural"]["n"], 1)
        for d in range(12, 30):                                # older days fall out after 14 days
            accuracy_update(store, [("petrol", "metro", "X", 0.0, 100 + d)], f"2026-11-{d:02d}")
        self.assertEqual(len(store["days"]), 14)
        self.assertNotIn("2026-11-11", store["days"])

    def test_merge_records_signed_difference_and_stratum(self):
        base = [anwb_station(1, 52.5, 13.4)]
        tk = parse_tk_stations(tk_body((52.5, 13.4, 1.90, 1.85, 1.75)), GermanyScraper(FakeSession()).price_entry)
        tk[0]["_stratum"] = "rural"
        acc = []
        GermanyScraper._merge(base, tk, add_extras=False, acc=acc)
        import zlib
        self.assertEqual(acc, [("petrol", "rural", "ARAL", 0.9, (zlib.crc32(b"de_tk_tk0") << 1)), ("diesel", "rural", "ARAL", 0.9, ((zlib.crc32(b"de_tk_tk0") << 1) | 1))])   # ANWB minus official, in ct, + dedupe key


class RiskyBrands(unittest.TestCase):
    def test_flags_only_anwb_stations_of_often_wrong_brands(self):
        import json, tempfile, pathlib
        f = pathlib.Path(tempfile.mkdtemp()) / "acc.json"
        f.write_text(json.dumps({"summary": {"worst_brands": [
            {"brand": "SPRINT", "n": 220, "over_2ct_pct": 35.0, "off_stations": 12}, {"brand": "ARAL", "n": 900, "over_2ct_pct": 5.0, "off_stations": 40}, {"brand": "TINY", "n": 5, "over_2ct_pct": 80.0, "off_stations": 4}]}}))
        sc, _ = make("test", FakeSession())
        sc.acc_path = f
        st = [dict(anwb_station(1, 52.5, 13.4), brand="Sprint"), dict(anwb_station(2, 52.6, 13.4), brand="Aral"), dict(anwb_station(3, 52.7, 13.4), brand="Tiny"),
              dict(anwb_station(4, 52.8, 13.4), brand="Sprint", source=germany.TK_SOURCE), dict(anwb_station(5, 52.9, 13.4), brand="Sprint", uncertain=True)]
        sc._flag_risky(st)
        self.assertEqual([bool(s.get("uncertain")) for s in st], [True, False, False, False, True])
        f.write_text(json.dumps({"summary": {"worst_brands": []}}))
        sc._flag_risky(st)                                    # flags are recomputed every run: nothing risky any more
        self.assertFalse(any(s.get("uncertain") for s in st))


class CheckedAt(unittest.TestCase):
    def test_official_prices_carry_the_read_time_but_no_updated_at(self):
        tk = parse_tk_stations(tk_body((52.5, 13.4, 1.90, 1.85, 1.75)), GermanyScraper(FakeSession()).price_entry, "2026-11-12T10:00:00+00:00")
        self.assertTrue(all(p["checked_at"] == "2026-11-12T10:00:00+00:00" and p["updated_at"] is None for p in tk[0]["prices"]))
        self.assertNotIn("checked_at", parse_tk_stations(tk_body((52.5, 13.4, 1.90, 1.85, 1.75)), GermanyScraper(FakeSession()).price_entry)[0]["prices"][0])

    def test_run_marks_upgraded_stations_checked(self):
        sc, _ = make("test", FakeSession([(200, tk_body((52.5, 13.4, 1.90, 1.85, 1.75)))]), ft=FakeTime(wall=1_700_000_000))
        out = run(sc, [anwb_station(1, 52.5, 13.4)])
        tkp = [p for p in out[0]["prices"] if p.get("source") == "tankerkoenig"]
        self.assertTrue(tkp and all(p["checked_at"].startswith("2023-11-14") for p in tkp))



class OneBadPump(unittest.TestCase):
    def test_one_stale_station_on_many_days_does_not_make_a_brand_risky(self):
        store = {}
        for day in range(25):                                                   # same single station, 3 ct off, every day, 25 days
            accuracy_update(store, [("petrol", "metro", "SOLO", 3.0, 111)] + [("petrol", "metro", "SOLO", 0.0, 200 + i) for i in range(2)], f"2026-11-{day + 1:02d}")
        w = [x for x in accuracy_summary(store)["worst_brands"] if x["brand"] == "SOLO"][0]
        self.assertEqual(w["off_stations"], 1)
        self.assertLess(w["off_stations"], RISKY_MIN_STATIONS)
        store = {}
        for st in range(6):                                                     # six different stations, all off, 4 days
            for day in range(4):
                accuracy_update(store, [("petrol", "metro", "CHAIN", 3.0, 300 + 2 * st)], f"2026-11-{day + 1:02d}")
        w = [x for x in accuracy_summary(store)["worst_brands"] if x["brand"] == "CHAIN"][0]
        self.assertGreaterEqual(w["off_stations"], RISKY_MIN_STATIONS)
        store = {}
        for st in range(3):                                                     # three pumps, each off in petrol AND diesel = 3 stations, not 6
            for fuel_bit in (0, 1):
                accuracy_update(store, [("petrol", "metro", "TRIO", 3.0, ((500 + st) << 1) | fuel_bit)] * 1, "2026-11-01")
        w = [x for x in accuracy_summary(store)["worst_brands"] if x["brand"] == "TRIO"]
        self.assertEqual(w[0]["off_stations"] if w else 3, 3)

    def test_days_are_dropped_by_calendar_not_by_count(self):
        store = {}
        accuracy_update(store, [("petrol", "metro", "X", 0.0, 2)], "2026-10-01")
        accuracy_update(store, [("petrol", "metro", "X", 0.0, 4)], "2026-11-14")        # the meter was off for six weeks
        self.assertEqual(list(store["days"]), ["2026-11-14"])


if __name__ == "__main__":
    unittest.main()
