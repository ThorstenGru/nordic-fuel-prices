"""Bugs found in the audit of 2026-12-28: each test failed before its fix."""
import asyncio
import json
import os
import sys
import tempfile
import unittest
from datetime import date, datetime, timezone
from pathlib import Path
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "tools"))
import chargers  # noqa: E402
import corridors  # noqa: E402
import elpris  # noqa: E402
import europe_index as ei  # noqa: E402
import fb_bot  # noqa: E402
import fb_daily  # noqa: E402
import fb_graph  # noqa: E402
import main as pipeline  # noqa: E402
import seo_pages as sp  # noqa: E402
from scrapers import finland  # noqa: E402
from scrapers.germany import GermanyScraper  # noqa: E402
from scrapers.romania import RomaniaScraper  # noqa: E402

NOW = datetime(2026, 12, 28, 12, tzinfo=timezone.utc)


def price(v, fuel="DIESEL", **kw):
    return dict(fuel_type=fuel, price=v, currency="EUR", unit="L", **kw)


class Prices(unittest.TestCase):
    def test_bulletin_average_is_not_a_station_price(self):
        st = [{"prices": [price(2.4, source="eu_oil_bulletin")]} for _ in range(50)] + [{"prices": [price(2.0, source="bensinpriser")]} for _ in range(6)]
        self.assertEqual((pipeline.price_stats(st, "EUR")["diesel"]["n"], pipeline.price_stats(st, "EUR")["diesel"]["median"]), (6, 2.0))

    def test_legal_maximum_counts_only_where_there_is_nothing_else(self):
        line = corridors.Line([[50.0, 5.0], [50.0, 5.01]])
        cap, real = dict(lat=50.0, lon=5.0, prices=[price(2.1, basis="regulated_max")]), dict(lat=50.0, lon=5.0, prices=[price(1.9)])
        rows = corridors.collect(line, [("BE", "EUR", [cap, real]), ("LU", "EUR", [cap])], {}, NOW)["DIESEL"]
        self.assertEqual([(r[0], r[1]) for r in rows], [(1.9, "BE"), (2.1, "LU")])

    def test_two_neighbours_do_not_overwrite_one_station(self):
        def s(i, lat, brand, p):
            return dict(id=i, name=brand, brand=brand, address="", city="", lat=lat, lon=13.0, source="x", confidence=1, prices=[price(p)])
        base = [s("de_1", 52.0, "JET", 1.7)]
        out = GermanyScraper._merge(base, [s("a", 52.0006, "Esso", 1.8), s("b", 52.0, "JET", 1.6)])      # Esso 67 m away, listed first
        self.assertEqual({x["brand"]: x["prices"][0]["price"] for x in out}, {"JET": 1.6, "Esso": 1.8})


class TownPageSeeds(unittest.TestCase):
    def test_every_places_country_has_its_list(self):      # deleted as "unused" on 2026-12-03: all Swedish and Austrian town pages were gone for 25 days
        for cc, cfg in sp.COUNTRIES.items():
            if cfg["mode"] == "places" and not cfg.get("bot_only"):
                self.assertTrue((sp.SEED_DIR / f"{cc}_places.json").exists(), cc)


class SmallerFindings(unittest.TestCase):
    def test_finnish_page_slug_is_a_real_town_name(self):
        self.assertEqual([finland._fi_query({"city": c, "address": "x"})[0] for c in ("Ha_meenlinna", "A_hta_ri", "Jyva_skyla_", "Vo_yri-Maksamaa", "Keha_ I", "Neste_Oil", "4-tie")],
                         ["Hämeenlinna", "Ähtäri", "Jyväskylä", "Vöyri-Maksamaa", "", "", ""])

    def test_finnish_outage_is_reported(self):
        async def none(*a, **k): return []
        async def nothing(*a, **k): return None
        class Anwb:
            def __init__(self, session): pass
            async def fetch_stations(self): return []
        s, seen = finland.FinlandScraper(None), []
        with mock.patch.object(s, "_fetch_slug", none), mock.patch.object(s, "_fetch_optional", none), mock.patch.object(finland, "_FIAnwb", Anwb), \
                mock.patch.object(finland._geo, "apply_geocoding", nothing), mock.patch.object(finland, "merge_sources", lambda r, c: (seen.extend(r), ([], None))[1]):
            try:
                asyncio.run(s.fetch_stations())
            except Exception:      # the report after the merge is not the point here
                pass
        self.assertFalse(next(r for r in seen if r.source_id == "polttoaine").ok)

    def test_romanian_neighbours_stay_and_old_entries_go(self):
        def f(brand, lat): return dict(brand=brand, name=brand, address="", lat=lat, lon=26.0, prices={})
        peco = {"p": dict(brand="OMV", lat=44.0, lon=26.0, source="peco-online.ro", seen_at="old")}
        RomaniaScraper._merge_official(peco, {"1": f("PETROM", 44.0), "2": f("OMV", 44.0005), "3": f("OMV", 44.001)}, "now")      # 56 and 111 m apart
        self.assertEqual((len(peco), "p" in peco), (3, False))
        RomaniaScraper._merge_official(peco, {"1": f("PETROM", 44.0002)}, "later")      # the same station, a slightly different position
        self.assertEqual(sorted(o["brand"] for o in peco.values()), ["OMV", "OMV", "PETROM"])

    def test_cheap_polish_lpg_is_kept_and_cheap_petrol_is_not(self):
        st = [dict(id="a", country="PL", lat=52.0, lon=21.0, prices=[dict(fuel_type=f, price=2.85, currency="PLN") for f in ("LPG", "95")])]
        self.assertEqual([p["fuel_type"] for p in pipeline.clean_stations(st)[0][0]["prices"]], ["LPG"])

    def test_planned_fast_charger_is_left_out(self):
        def cs(status): return dict(csmd=dict(Position="(59.0,18.0)", City="X"), attr=dict(st={"21": dict(attrvalid="1", trans=status)}, conn={"1": {"4": dict(attrvalid="39", trans="CCS"), "5": dict(attrvalid="1", trans="150 kW")}}))
        with mock.patch.object(chargers, "_nobil_attr", lambda a, k: (str((a.get(k) or {}).get("attrvalid", "")), str((a.get(k) or {}).get("trans", "")))), mock.patch.object(chargers, "DC_CONN", {"39": 1}):
            self.assertEqual([len(chargers.reduce_nobil_dc({"chargerstations": [cs(x)]})) for x in ("In operation", "Planned site")], [1, 0])

    def test_unreadable_electricity_history_writes_nothing(self):
        async def unreadable(*a, **k): return None
        with mock.patch.object(elpris, "fetch_prev", unreadable), mock.patch.object(elpris, "write_json", side_effect=AssertionError("written")):
            self.assertEqual(asyncio.run(elpris.run()), 0)

    def test_bot_goes_on_after_a_deleted_post(self):
        class G:
            read = []
            def verify_page(self, *a): pass
            def get_comments(self, pid, tok):
                self.read.append(pid)
                if pid in self.gone: raise fb_graph.GraphError("deleted")
                return []
        log = [dict(date="2026-12-28", format="post", post_id=p) for p in ("1", "2")]
        for gone, code in (({"1"}, 0), ({"1", "2"}, 1)):
            g = G(); g.gone = gone; g.read = []
            with mock.patch.object(fb_bot, "creds", lambda: ("9", "t")), mock.patch.object(fb_daily, "read_log", lambda: log), mock.patch.object(fb_bot, "_fix_header", lambda: None):
                self.assertEqual((fb_bot.run_replies(True, graph=g, today=date(2026, 12, 28)), g.read), (code, ["1", "2"]))


class EuropeHistory(unittest.TestCase):
    def run_main(self, n, history, d, backup):
        cs = [dict(country=cc, status="ok", fetched_at=datetime.now(timezone.utc).isoformat(), grade="A", source="x",
                   stats_eur={f: dict(n=500, median=1.5 + i / 20) for f in ("p95", "diesel")})
              for i, cc in enumerate(["SE", "DK", "DE", "PL", "NL", "AT", "CZ", "FR", "ES", "PT"][:n])]
        d.mkdir()
        (d / "meta.json").write_text(json.dumps({"countries": cs}), encoding="utf-8")
        with mock.patch.object(ei, "load_history", lambda: history), mock.patch.object(ei, "make_card", lambda *a: False):
            self.assertEqual(ei.main(d, backup), 0)

    def test_history_and_pages_survive_a_failed_read_and_too_few_countries(self):
        with tempfile.TemporaryDirectory() as t:
            t = Path(t)
            self.run_main(10, [{"date": "2026-12-01", "p95": {}, "diesel": {}}], t / "a", t / "bak")
            for i, lost in enumerate((None, [])):      # unreadable, and already gone from the site
                self.run_main(10, lost, t / f"b{i}", t / "bak")
                self.assertEqual(json.loads((t / f"b{i}" / "index_history.json").read_text())[0]["date"], "2026-12-01")
            self.run_main(3, [], t / "c", t / "bak")
            for f in ("index_history.json", "europe/index.html", "open-data/national-averages.json", "sitemap-europe.xml"):
                self.assertTrue((t / "c" / f).exists(), f)


class PlannedDay(unittest.TestCase):
    def test_late_cron_keeps_its_day(self):
        with mock.patch.dict(os.environ, {"GITHUB_EVENT_NAME": "schedule"}):
            for h, day in (((8, 16, 20), 8), ((9, 1, 56), 8), ((9, 7, 43), 8)):      # planned Tuesday 8 December, started up to 15 hours late
                self.assertEqual(fb_daily.planned_day(datetime(2026, 12, *h, tzinfo=timezone.utc)).day, day)
        with mock.patch.dict(os.environ, {"GITHUB_EVENT_NAME": "workflow_dispatch"}):
            self.assertEqual(fb_daily.planned_day(datetime(2026, 12, 9, 7, tzinfo=timezone.utc)).day, 9)


if __name__ == "__main__":
    unittest.main()
