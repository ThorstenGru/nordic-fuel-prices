"""Bugs found in the audit of 2026-12-28: each test failed before its fix."""
import json
import os
import sys
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "tools"))
import corridors  # noqa: E402
import europe_index as ei  # noqa: E402
import fb_daily  # noqa: E402
import main as pipeline  # noqa: E402
import seo_pages as sp  # noqa: E402
from scrapers.germany import GermanyScraper  # noqa: E402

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
