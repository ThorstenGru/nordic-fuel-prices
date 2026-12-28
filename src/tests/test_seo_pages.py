import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import seo_pages as sp  # noqa: E402

sp.TREND_BASE = None   # tests never touch the network


class JsonLd(unittest.TestCase):
    def test_script_end_in_a_name_cannot_close_the_block(self):
        cfg = sp.COUNTRIES["se"]
        html = sp.page(cfg, "T", "d", "https://x/", "H", "<p>b</p>", [{"name": "</script><b>x"}], "", "2026-11-07", "f")
        self.assertNotIn("</script><b>", html)
        self.assertIn("<\\/script>", html)


class GermanNotice(unittest.TestCase):
    def test_only_german_pages_load_the_notice(self):
        page = lambda cc: sp.page(sp.COUNTRIES[cc], "T", "d", f"https://eurofuelprices.com/{cc}/", "H", "<p>b</p>", [], "", "2026-12-28", "f")
        self.assertIn('src="/de2027.js"', page("de"))
        self.assertNotIn("de2027", page("at"))


class ShareLink(unittest.TestCase):
    def test_every_page_has_an_encoded_facebook_share_link(self):
        html = sp.page(sp.COUNTRIES["de"], "T", "d", "https://eurofuelprices.com/de/x?a=1&b=2", "H", "<p>b</p>", [], "", "2026-11-07", "f")
        self.assertIn("sharer.php?u=https%3A%2F%2Feurofuelprices.com%2Fde%2Fx%3Fa%3D1%26b%3D2", html)
        self.assertIn("Auf Facebook teilen", html)
        self.assertNotIn("connect.facebook.net", html)   # a plain link, no Meta script


BOT_ONLY_LANGS = {c["lang"] for c in sp.COUNTRIES.values() if c.get("bot_only")}


class NewCountries(unittest.TestCase):
    def test_every_country_has_its_language_texts(self):
        for cc, cfg in sp.COUNTRIES.items():
            if cfg.get("bot_only"):   # no pages, only the reply bot (fb_local)
                continue
            self.assertIn(cfg["lang"], sp.TXT, cc)
            self.assertIn(cfg["lang"], sp.MONTHS, cc)
            sp.slugify("Łódź", cfg["lang"])   # must not raise

    def test_belgium_drops_the_legal_maximum_but_keeps_real_prices(self):
        import json, tempfile, pathlib
        from datetime import datetime, timezone
        st = [dict(id=f"b{i}", lat=50.8 + i * 0.001, lon=4.4, city="Brussel", brand="X",
                   prices=[dict(fuel_type="95", octane=95, price=1.842 if i else 1.70, currency="EUR", unit="L")]) for i in range(6)]
        d = pathlib.Path(tempfile.mkdtemp())
        (d / "be.json").write_text(json.dumps(dict(meta=dict(source="ANWB", fetched_at="2026-11-11T08:00:00+00:00"), stations=st)))
        old = sp.DATA_DIR
        sp.DATA_DIR = d
        try:
            sp.build_country("be", dict(sp.COUNTRIES["be"]), datetime(2026, 11, 11, 9, tzinfo=timezone.utc))
        finally:
            sp.DATA_DIR = old
        html = (d / "be" / "brussel" / "index.html").read_text(encoding="utf-8")
        self.assertIn("1,700", html)
        self.assertNotIn("1,842", html)


class TownPageUpgrade(unittest.TestCase):
    def _build(self, trend=None):
        import json, tempfile, pathlib
        from datetime import datetime, timezone
        st = [dict(id=f"b{i}", lat=50.8 + i * 0.001, lon=4.4, city="Brussel", brand="X", address="Rue 1",
                   prices=[dict(fuel_type="95", octane=95, price=1.70 + i * 0.01, currency="EUR", unit="L"),
                           dict(fuel_type="DIESEL", price=1.90 + i * 0.01, currency="EUR", unit="L")]) for i in range(6)]
        d = pathlib.Path(tempfile.mkdtemp())
        (d / "be.json").write_text(json.dumps(dict(meta=dict(source="ANWB", fetched_at="2026-11-11T08:00:00+00:00"), stations=st)))
        old_dir, old_load = sp.DATA_DIR, sp.load_trend
        sp.DATA_DIR, sp.load_trend = d, lambda cc: trend or {}
        try:
            sp.build_country("be", dict(sp.COUNTRIES["be"], ceiling_share=0), datetime(2026, 11, 11, 9, tzinfo=timezone.utc))
        finally:
            sp.DATA_DIR, sp.load_trend = old_dir, old_load
        return d / "be"

    def test_title_has_prices_faq_trust_line_and_trend_file(self):
        import json
        out = self._build()
        html = (out / "brussel" / "index.html").read_text(encoding="utf-8")
        self.assertIn("<title>Diesel Brussel: vanaf 1,900 €/L · benzine vanaf 1,700 €/L", html)
        self.assertIn("FAQPage", html)
        self.assertIn("Gecontroleerd", html)
        t = json.loads((out / "trend.json").read_text())
        self.assertEqual(t["d"]["brussel"]["2026-11-11"]["DIESEL"], 1.925)

    def test_change_since_previous_day_is_shown(self):
        out = self._build({"brussel": {"2026-11-10": {"DIESEL": 1.90, "P95": 1.70}}})
        html = (out / "brussel" / "index.html").read_text(encoding="utf-8")
        self.assertIn("Verandering sinds 10 nov: +0,025 €/L", html)

    def test_dropped_town_keeps_a_redirect_page_instead_of_404(self):
        old_base, old_prev = sp.TREND_BASE, sp._prev_json
        sp.TREND_BASE = "http://x"
        sp._prev_json = lambda u: (f'<loc>{sp.SITE}/be/weg/</loc><loc>{sp.SITE}/be/brussel/</loc>' if u.endswith("sitemap-be.xml") else '["alt"]')
        try:
            out = self._build()
        finally:
            sp.TREND_BASE, sp._prev_json = old_base, old_prev
        self.assertIn('url=/be/', (out / "weg" / "index.html").read_text(encoding="utf-8"))
        self.assertIn('url=/be/', (out / "alt" / "index.html").read_text(encoding="utf-8"))
        self.assertIn("FAQPage", (out / "brussel" / "index.html").read_text(encoding="utf-8"))   # built towns are not overwritten
        self.assertEqual(sorted(__import__("json").loads((out / "retired.json").read_text())), ["alt", "weg"])

    def test_c9_bad_previous_state_is_ignored_and_slugs_are_validated(self):
        old_base, old_prev = sp.TREND_BASE, sp._prev_json
        sp.TREND_BASE = "http://x"
        # retired.json is an error page, the sitemap carries a path-traversal slug and a good one
        sp._prev_json = lambda u: ("<html>502</html>" if u.endswith("retired.json") else f'<loc>{sp.SITE}/be/weg/</loc><loc>{sp.SITE}/be/..%2Fx/</loc>')
        try:
            out = self._build()
        finally:
            sp.TREND_BASE, sp._prev_json = old_base, old_prev
        self.assertEqual(__import__("json").loads((out / "retired.json").read_text()), ["weg"])

    def test_no_history_means_no_change_line(self):
        html = (self._build() / "brussel" / "index.html").read_text(encoding="utf-8")
        self.assertNotIn("Verandering sinds", html)


class GermanAccuracyLine(unittest.TestCase):
    def test_footer_shows_measured_accuracy_when_the_file_exists(self):
        import json, tempfile, pathlib
        from datetime import datetime, timezone
        d = pathlib.Path(tempfile.mkdtemp())
        st = [dict(id=f"d{i}", lat=52.5 + i * 0.001, lon=13.4, city="Berlin", brand="X", address="Str 1",
                   prices=[dict(fuel_type="E10", octane=95, price=1.80, currency="EUR", unit="L"), dict(fuel_type="DIESEL", price=1.90, currency="EUR", unit="L")]) for i in range(5)]
        (d / "de.json").write_text(json.dumps(dict(meta=dict(source="anwb + tankerkoenig", fetched_at="2026-11-11T08:00:00+00:00"), stations=st)))
        (d / "de_accuracy.json").write_text(json.dumps({"summary": {"n": 26209, "within_1ct_pct": 85.3, "days": 2, "abs_p90_ct": 4.0}}))
        old_dir, old_load = sp.DATA_DIR, sp.load_trend
        sp.DATA_DIR, sp.load_trend = d, lambda cc: {}
        try:
            sp.build_country("de", dict(sp.COUNTRIES["de"]), datetime(2026, 11, 11, 9, tzinfo=timezone.utc))
        finally:
            sp.DATA_DIR, sp.load_trend = old_dir, old_load
        html = (d / "de" / "berlin" / "index.html").read_text(encoding="utf-8")
        self.assertIn("85,3 % von 26209 Stichproben", html)


class StaleSource(unittest.TestCase):
    def test_pages_survive_a_stale_timestamped_source(self):
        import json, tempfile, pathlib
        from datetime import datetime, timezone
        d = pathlib.Path(tempfile.mkdtemp())
        old = "2026-10-01T06:00:00+00:00"   # six weeks before 'now': every price is past the age limit
        st = [dict(id=f"i{i}", lat=41.9 + i * 0.001, lon=12.5, city="Roma", brand="X", address="Via 1",
                   prices=[dict(fuel_type="E5", octane=95, price=1.99, currency="EUR", unit="L", updated_at=old), dict(fuel_type="DIESEL", price=2.1, currency="EUR", unit="L", updated_at=old)]) for i in range(4)]
        (d / "it.json").write_text(json.dumps(dict(meta=dict(source="mimit.gov.it", status="stale", fetched_at=old), stations=st)))
        old_dir, old_load = sp.DATA_DIR, sp.load_trend
        sp.DATA_DIR, sp.load_trend = d, lambda cc: {}
        try:
            out = sp.build_country("it", dict(sp.COUNTRIES["it"]), datetime(2026, 11, 12, 9, tzinfo=timezone.utc))
        finally:
            sp.DATA_DIR, sp.load_trend = old_dir, old_load
        self.assertTrue(out)                                    # used to be "no eligible towns - skipped"
        self.assertTrue((d / "it" / "roma" / "index.html").exists())


class BelgiumAlternates(unittest.TestCase):
    def test_hreflang_only_between_pages_that_exist_in_both_sets(self):
        import tempfile
        from pathlib import Path
        with tempfile.TemporaryDirectory() as t:
            a, b = Path(t) / "be", Path(t) / "be-fr"
            for d, slugs in ((a, ["", "gent/", "brugge/"]), (b, ["", "gent/", "liege/"])):
                for sl in slugs:
                    (d / sl).mkdir(parents=True, exist_ok=True)
                    (d / sl / "index.html").write_text('<head><meta property="og:type" content="website"></head>', encoding="utf-8")
            n = sp.link_alternates(a, b, "nl-BE", "fr-BE", "https://x/be/", "https://x/be-fr/")
            self.assertEqual(n, 4)                                                       # hub + gent, both files each
            h = (a / "gent" / "index.html").read_text(encoding="utf-8")
            self.assertIn('hreflang="fr-BE" href="https://x/be-fr/gent/"', h)
            self.assertIn('hreflang="x-default" href="https://x/be/gent/"', h)
            self.assertNotIn("hreflang", (a / "brugge" / "index.html").read_text(encoding="utf-8"))   # no French twin: no alternate
            self.assertEqual(sp.link_alternates(a, b, "nl-BE", "fr-BE", "https://x/be/", "https://x/be-fr/"), 0)   # idempotent


class CheapestAge(unittest.TestCase):
    def test_every_language_has_the_facebook_line_and_footers_link_to_the_page(self):
        for lang, x in sp.TXT.items():
            if lang in BOT_ONLY_LANGS:
                continue
            self.assertIn("fb_follow", x, lang)
        self.assertIn("facebook.com/eurofuelprices", sp.FACEBOOK)

    def test_every_language_has_the_age_words_and_rel_age_reads_right(self):
        from datetime import datetime, timedelta, timezone
        now = datetime(2026, 11, 15, 12, tzinfo=timezone.utc)
        for lang, x in sp.TXT.items():
            if lang in BOT_ONLY_LANGS:
                continue
            for k in ("rep", "chk", "a_today", "a_yday", "a_h", "a_d"):
                self.assertIn(k, x, f"{lang}.{k}")
        x = sp.TXT["de"]
        self.assertEqual(sp.rel_age(now - timedelta(minutes=20), now, x), "heute")
        self.assertEqual(sp.rel_age(now - timedelta(hours=5), now, x), "vor 5 Std.")
        self.assertEqual(sp.rel_age(now - timedelta(hours=30), now, x), "gestern")
        self.assertEqual(sp.rel_age(now - timedelta(days=3, hours=2), now, x), "vor 3 Tagen")
        self.assertEqual(sp.rel_age(None, now, x), "")


class EuropeLink(unittest.TestCase):
    def test_every_page_links_to_the_comparison_page_in_its_language(self):
        for lang, path in (("de", "/europe/de/"), ("sv", "/europe/sv/"), ("da", "/europe/da/"), ("it", "/europe/")):
            html = sp.page({"lang": lang}, "t", "d", "https://x/", "h", "b", [], "", "today", "foot")
            self.assertIn(f'<a href="{path}">{sp.EUROPE_LINK[lang]}</a>', html)
        self.assertEqual(set(sp.EUROPE_LINK), set(sp.TXT))


class History(unittest.TestCase):
    def test_chart_is_drawn_from_the_bulletin_file_and_skipped_without_it(self):
        import json
        import tempfile
        from pathlib import Path
        with tempfile.TemporaryDirectory() as t:
            old = sp.DATA_DIR
            sp.DATA_DIR = Path(t)
            try:
                cfg, x = sp.COUNTRIES["se"], sp.TXT["sv"]
                labels = dict(cfg["fuels"])
                self.assertEqual(sp.history_html("se", cfg, x, labels), "")                          # no file: no block
                dates = [f"2025-{1 + i // 4:02d}-{1 + (i % 4) * 7:02d}" for i in range(40)]
                (Path(t) / "wob_history.json").write_text(json.dumps({"dates": dates, "c": {"SE": {"p": [1.5 + i / 100 for i in range(40)], "d": [1.9 - i / 100 for i in range(40)]}}}), encoding="utf-8")
                h = sp.history_html("se", cfg, x, labels)
                self.assertIn("<polyline", h)
                self.assertEqual(h.count("<polyline"), 2)
                self.assertIn("Weekly Oil Bulletin", h)
                self.assertIn("2025", h)
                self.assertEqual(sp.history_html("ch", sp.COUNTRIES["ch"], sp.TXT["de"], dict(sp.COUNTRIES["ch"]["fuels"])), "")   # Switzerland is not in the bulletin
            finally:
                sp.DATA_DIR = old


if __name__ == "__main__":
    unittest.main()


class TownGrace(unittest.TestCase):
    """C-13: a town that stops qualifying keeps its page for GRACE_DAYS, then falls to the redirect stub."""
    def town(self, name, rows=1, slug=None):
        t = {"name": name, "rows": [({"id": i}, 0) for i in range(rows)], "display": name}
        if slug:
            t["slug"] = slug
        return t

    def test_grace_window(self):
        ok, thin = self.town("Kiruna", 3, "kiruna"), self.town("Arvidsjaur", 1)
        kept, st = sp.apply_grace([ok], [ok, thin], {"arvidsjaur": "2026-12-01"}, "2026-12-03", "sv")
        self.assertEqual([t["slug"] for t in kept], ["kiruna", "arvidsjaur"])
        self.assertEqual(st, {"kiruna": "2026-12-03", "arvidsjaur": "2026-12-01"})   # graced town keeps its old date
        kept, st = sp.apply_grace([ok], [ok, thin], {"arvidsjaur": "2026-11-25"}, "2026-12-03", "sv")   # 8 days: over
        self.assertEqual([t["slug"] for t in kept], ["kiruna"])
        self.assertNotIn("arvidsjaur", st)
        kept, _ = sp.apply_grace([ok], [ok, self.town("Nowhere", 0)], {"nowhere": "2026-12-02"}, "2026-12-03", "sv")   # no station left: nothing to show
        self.assertEqual(len(kept), 1)
        kept, _ = sp.apply_grace([ok], [ok, thin], {"arvidsjaur": "junk"}, "2026-12-03", "sv")
        self.assertEqual(len(kept), 1)
