import os
import sys
import tempfile
import unittest
import unittest.mock
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import europe_index as ei  # noqa: E402

NOW = datetime(2026, 11, 10, 12, 0, tzinfo=timezone.utc)


def country(cc, p95=None, diesel=None, n=400, status="ok", age_h=1, grade="B"):
    st = {}
    if p95 is not None:
        st["p95"] = {"n": n, "median": p95}
    if diesel is not None:
        st["diesel"] = {"n": n, "median": diesel}
    return {"country": cc, "status": status, "grade": grade, "source": "x",
            "fetched_at": (NOW - timedelta(hours=age_h)).isoformat(), "stats_eur": st}


class Eligible(unittest.TestCase):
    def test_trust_filter(self):
        meta = {"countries": [country("DE", 1.9, 2.1), country("FR", 1.8, 1.9, status="stale"),
                              country("ES", 1.6, 1.7, age_h=40), country("PL", 1.5, 1.6, n=5),
                              country("ZZ", 1.0, 1.0)]}
        e = ei.eligible(meta, NOW)
        self.assertEqual(list(e), ["DE"])            # stale, too old, too few stations and unknown codes are dropped
        self.assertEqual(e["DE"]["p95"]["median"], 1.9)

    def test_fuel_missing_is_skipped_per_fuel(self):
        e = ei.eligible({"countries": [country("DE", 1.9, None)]}, NOW)
        self.assertIn("p95", e["DE"])
        self.assertNotIn("diesel", e["DE"])


class History(unittest.TestCase):
    def test_one_snapshot_per_day_and_7d_change(self):
        elig = {"DE": {"p95": {"median": 1.9}, "diesel": {"median": 2.1}}}
        h = ei.update_history([], elig, "2026-11-03")
        h = ei.update_history(h, elig, "2026-11-03")             # same day replaces, never duplicates
        self.assertEqual(len(h), 1)
        self.assertEqual(ei.change_7d_value(h, "2026-11-10", "p95", "DE", 1.95), 0.05)
        self.assertIsNone(ei.change_7d_value(h, "2026-11-05", "p95", "DE", 1.95))   # only 2 days old -> no claim
        self.assertIsNone(ei.change_7d_value(h, "2026-11-10", "p95", "FR", 1.95))   # country absent then


class Pairs(unittest.TestCase):
    def test_sentence_names_the_cheaper_country(self):
        elig = {"DE": {"p95": {"median": 2.0, "n": 9, "grade": "B"}}, "PL": {"p95": {"median": 1.5, "n": 9, "grade": "B"}}}
        s = ei.pair_sentence("DE", "PL", ei.pair_rows(elig, "DE", "PL"))
        self.assertIn("cheaper in Poland than in Germany", s)
        self.assertIn("€25.00", s)                                # 0.50 x 50 L

    def test_equal_medians_are_not_called_cheaper(self):
        elig = {"DE": {"p95": {"median": 1.5, "n": 9, "grade": "B"}}, "PL": {"p95": {"median": 1.5004, "n": 9, "grade": "B"}}}
        s = ei.pair_sentence("DE", "PL", ei.pair_rows(elig, "DE", "PL"))
        self.assertIn("costs the same", s)
        self.assertNotIn("cheaper", s)

    def test_writes_pages_and_open_data(self):
        countries = [country(cc, 1.5 + i / 20, 1.7 + i / 20) for i, cc in
                     enumerate(["SE", "DK", "DE", "PL", "NL", "AT", "CZ", "FR", "ES", "PT"])]
        for c in countries:
            c["fetched_at"] = datetime.now(timezone.utc).isoformat()
        import json
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            (d / "meta.json").write_text(json.dumps({"countries": countries}), encoding="utf-8")
            orig = ei.load_history
            ei.load_history = lambda: []
            try:
                self.assertEqual(ei.main(d), 0)
            finally:
                ei.load_history = orig
            self.assertTrue((d / "europe" / "index.html").exists())
            self.assertTrue((d / "europe" / "fuel-prices-sweden-vs-denmark" / "index.html").exists())
            for lang in ("sv", "de", "da"):
                self.assertIn(f'<html lang="{lang}">', (d / "europe" / lang / "index.html").read_text(encoding="utf-8"))
            self.assertIn("country,name,fuel", (d / "open-data" / "national-averages.csv").read_text(encoding="utf-8"))

    def test_quick_answers_name_the_cheapest_and_dearest_country_in_every_language(self):
        elig = ei.eligible({"countries": [country("PL", 1.40, 1.70), country("SE", 1.60, 1.90), country("NO", 2.20, 2.50)]}, NOW)
        for lang in ("en", "sv", "de", "da"):
            nm = ei.NAMES if lang == "en" else ei._names(ei.LANG_TXT[lang]["names"])
            html, ld = ei.faq_block(elig, nm, lang, "2026-11-10T12:00:00")
            self.assertEqual(ld["@type"], "FAQPage")
            self.assertEqual(len(ld["mainEntity"]), 3)
            first = ld["mainEntity"][0]["acceptedAnswer"]["text"]
            self.assertIn("2026-11-10", first)
            self.assertIn(nm["PL"], first)                       # cheapest
            self.assertIn(nm["NO"], first)                       # dearest
            self.assertIn("1.400", first)
            self.assertIn("<strong>", html)
        # fewer than two countries with a fuel: no block, no markup that would claim a ranking
        self.assertEqual(ei.faq_block({"PL": {"p95": {"median": 1.4, "n": 500, "grade": "C"}}}, ei.NAMES, "en", "2026-11-10"), ("", None))

    def test_share_card_png(self):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "og" / "x.png"
            if ei.make_card(f, "Fuel prices: Sweden vs Denmark", "Diesel is cheaper in Sweden", "= 10 on a 50 L fill-up"):
                self.assertEqual(f.read_bytes()[1:4], b"PNG")
            else:
                self.assertFalse(f.exists())      # no Pillow: no file, page falls back to the default image

    def test_too_few_countries_keeps_previous_page(self):
        import json
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            (d / "meta.json").write_text(json.dumps({"countries": [country("DE", 1.9, 2.1)]}), encoding="utf-8")
            self.assertEqual(ei.main(d), 0)
            self.assertFalse((d / "europe").exists())


class CountryLinks(unittest.TestCase):
    def test_footer_links_built_country_sets(self):
        with tempfile.TemporaryDirectory() as d:
            for n in ("de", "be-fr", "europe", "seo", "routes"):
                (Path(d) / f"sitemap-{n}.xml").write_text("", encoding="utf-8")
            with unittest.mock.patch.object(ei, "DATA_DIR", Path(d)):
                h = ei.foot("2026-12-24")
        self.assertIn('<a href="/de/">Germany</a>', h)
        self.assertIn('<a href="/be-fr/">Belgium (français)</a>', h)
        self.assertNotIn('href="/seo/"', h)


if __name__ == "__main__":
    unittest.main()


class LoadHistory(unittest.TestCase):
    """C-1: an unreadable history must not become an empty one that overwrites 400 days."""
    def _with(self, urlopen):
        import urllib.request
        with unittest.mock.patch.object(urllib.request, "urlopen", urlopen), unittest.mock.patch.object(ei.time, "sleep", lambda s: None):
            return ei.load_history()

    def test_404_means_no_history_yet(self):
        import urllib.error
        def u(*a, **k):
            raise urllib.error.HTTPError("u", 404, "nf", {}, None)
        self.assertEqual(self._with(u), [])

    def test_second_source_is_used_when_the_first_fails(self):
        import io
        calls = []
        def u(req, **k):
            calls.append(req.full_url.split("/")[2])
            if len(calls) <= 3:
                raise OSError("net")
            return io.BytesIO(b'[{"date":"2026-12-02"}]')
        self.assertEqual(self._with(u), [{"date": "2026-12-02"}])
        self.assertEqual(calls[0], "eurofuelprices.com"); self.assertEqual(calls[-1], "raw.githubusercontent.com")

    def test_failure_is_none_not_empty(self):
        def u(*a, **k):
            raise OSError("net")
        self.assertIsNone(self._with(u))

    def test_main_still_builds_the_pages_when_history_unreadable(self):
        countries = [country(cc, 1.5 + i / 20, 1.7 + i / 20) for i, cc in
                     enumerate(["SE", "DK", "DE", "PL", "NL", "AT", "CZ", "FR", "ES", "PT"])]
        for c in countries:
            c["fetched_at"] = datetime.now(timezone.utc).isoformat()
        import json
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            (d / "meta.json").write_text(json.dumps({"countries": countries}), encoding="utf-8")
            orig = ei.load_history
            ei.load_history = lambda: None
            try:
                self.assertEqual(ei.main(d), 0)
            finally:
                ei.load_history = orig
            self.assertTrue((d / "index_history.json").exists()); self.assertTrue((d / "europe" / "index.html").exists())
            self.assertTrue((d / "open-data" / "national-averages.json").exists())
