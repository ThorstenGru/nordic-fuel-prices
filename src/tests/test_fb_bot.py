import json
import os
import sys
import tempfile
import unittest
from datetime import date, datetime, timezone
from pathlib import Path

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "tools"))
import fb_bot  # noqa: E402
import fb_daily  # noqa: E402
import fb_graph  # noqa: E402
import fb_local  # noqa: E402


def station(i, city, lat, lon, p95, diesel):
    return {"id": f"s{i}", "brand": f"Brand{i}", "address": f"Str. {i}", "city": city, "lat": lat, "lon": lon,
            "prices": [{"fuel_type": "E10", "octane": 95, "price": p95, "currency": "EUR", "unit": "L", "updated_at": None},
                       {"fuel_type": "DIESEL", "price": diesel, "currency": "EUR", "unit": "L", "updated_at": None}]}


STATIONS = [station(i, "Hamburg", 53.55 + i * 0.005, 10.0, 1.8 + i * 0.01, 2.0 + i * 0.01) for i in range(6)]
STATIONS += [station(99, "Hamburg", 54.6, 10.0, 1.0, 1.0)]          # ~120 km away: outside 10 km, must never be quoted
DE_JSON = json.dumps({"stations": STATIONS})


def fetch(url, dest=None, timeout=30):
    return DE_JSON if url.endswith("/de.json") else None


class Graph:
    def __init__(self, comments=()):
        self.posts, self.replies, self.comments, self.likes = [], [], list(comments), []

    def follower_cities(self, pid, tok):
        return {}

    def verify_page(self, pid, tok):
        return "Euro Fuel Prices"

    def post_photo(self, pid, tok, message, image_url):
        self.posts.append((message, image_url))
        return "123_456"

    def get_comments(self, post_id, tok):
        return self.comments

    def reply(self, cid, tok, message):
        self.replies.append((cid, message))
        return "r1"

    def like(self, cid, tok):
        self.likes.append(cid)
        return True


class Local(unittest.TestCase):
    def test_match_comment(self):
        self.assertEqual(fb_local.match_comment("Hamburg, Germany"), ("Hamburg", "de"))
        self.assertEqual(fb_local.match_comment("Wien"), ("Wien", None))
        self.assertIsNone(fb_local.match_comment("great idea, thanks for building this tool for everybody"))
        self.assertEqual(fb_local.match_comment("Oslo, Norway"), ("Oslo", "no"))   # Nordics and DACH are answered (2026-11-16)
        self.assertIsNone(fb_local.match_comment("Reykjavik, Iceland"))              # Iceland: no city field in its feed

    def test_answer_only_quotes_stations_within_10_km(self):
        text = fb_local.answer_for("Hamburg", "de", fetch)
        self.assertIn("within 10 km of Hamburg", text)
        self.assertIn("Brand0", text)
        self.assertNotIn("Brand99", text)
        self.assertNotIn("1,000", text)
        self.assertEqual(fb_local.answer_for("Atlantis", "de", fetch), fb_local.NO_TOWN["en"])      # town + country given: ask for a larger town
        self.assertIsNone(fb_local.answer_for("Atlantis", "de", lambda *a, **k: None))              # data did not load: say nothing

    def test_ambiguous_or_unknown_town_gets_no_answer(self):
        self.assertIsNone(fb_local.answer_for("Nowhereville", None, fetch))


class Advice(unittest.TestCase):
    NOW = datetime(2026, 12, 23, 12, tzinfo=timezone.utc)

    def at(self, *rows):
        return [{"id": i, "brand": f"B{i}", "address": f"Weg {i}", "city": "Linz", "lat": 48.3 + d / 111.2, "lon": 14.28, "source": "e-control.at",
                 "prices": [{"fuel_type": "DIESEL", "price": p, "currency": "EUR", "unit": "L", "updated_at": None}]} for i, (d, p) in enumerate(rows)]

    @staticmethod
    def line(s):
        return fb_local.km(48.3, 14.28, s["lat"], s["lon"]) * 1.3

    @staticmethod
    def route(km=5.0, toll=False, ferry=False):
        return json.dumps({"trip": {"summary": {"length": 2 * km, "has_toll": False}, "legs": [{"summary": {"has_ferry": ferry}}, {"summary": {"has_toll": toll}}]}})

    def test_real_roads_decide(self):
        rows = self.at((0.8, 1.904), (3, 1.83), (12, 1.70), (4, 1.9))             # the cheapest pump is across the bridge
        ask = lambda far: fb_local.advise(rows, "at", 48.3, 14.28, "DIESEL", lambda s: far.get(s["id"], self.line(s)), self.NOW)
        inf = float("inf")
        self.assertEqual(ask({})[1]["id"], 2)
        self.assertEqual(ask({2: inf})[1]["id"], 1)
        self.assertEqual(ask({2: 40})[1]["id"], 1)
        self.assertEqual(ask({2: inf, 1: inf})[0], False)
        self.assertIsNone(ask({0: inf, 1: inf, 2: inf, 3: inf}))
        calls = []
        self.assertIsNone(fb_local.advise(self.at(*[(1 + i / 10, 1.9) for i in range(40)]), "at", 48.3, 14.28, "DIESEL", lambda s: calls.append(s) or inf, self.NOW))
        self.assertEqual(len(calls), fb_local.ADV_ROUTES)
        far = self.at((1, 2.0), *[(6 + i / 10, 1.8 - i / 500) for i in range(20)])        # limit reached: the best checked one
        drive, s, _, save = fb_local.advise(far, "at", 48.3, 14.28, "DIESEL", lambda s: self.line(s) + (9 if s["id"] else 0), self.NOW)
        self.assertTrue(drive and s["id"] and save >= 2)
        dense = self.at(*[(1 + i / 10, 1.7 if i == 30 else 1.9) for i in range(40)])      # every road longer than estimated
        self.assertEqual(fb_local.advise(dense, "at", 48.3, 14.28, "DIESEL", lambda s: 1.8 * self.line(s), self.NOW)[1]["id"], 30)

    def test_toll_on_the_way_back_and_ferries_rule_a_station_out(self):
        s = {"lat": 38.65, "lon": -8.99}
        km = lambda body: fb_local.road_km(lambda url, timeout=0: body, 38.722, -9.139, s)
        self.assertEqual(km(self.route(5)), 5)
        self.assertEqual(km(self.route(5, toll=True)), float("inf"))
        self.assertEqual(km(self.route(5, ferry=True)), float("inf"))
        for bad in (None, "<html>", "{}"):
            self.assertRaises(fb_local.RouterDown, km, bad)

    def test_router_down_means_the_plain_list_not_advice(self):
        doc = json.dumps({"stations": self.at((-9, 1.95), (-1, 1.99), (0, 1.969), (1, 1.899), (9, 1.871))})
        get = lambda url, dest=None, timeout=30: doc if url.endswith("/at.json") else None
        self.assertNotIn("/?at=", fb_local.answer_for("Linz", "at", get, lang="de") or "")
        self.assertIsNone(fb_local.advice_post(get, [], date(2026, 12, 25)))

    def test_real_fetch_handles_both_the_site_and_the_router(self):
        from unittest import mock
        done = mock.Mock(returncode=0, stdout=b"ok")
        with mock.patch.object(fb_daily.subprocess, "run", return_value=done) as run, mock.patch.object(fb_daily.time, "sleep") as nap:
            self.assertEqual(fb_daily.fetch("https://eurofuelprices.com/at.json"), "ok")
            nap.assert_not_called()
            self.assertEqual(fb_daily.fetch(fb_local.ROUTER + "x"), "ok")
            nap.assert_called_once()
            self.assertIn("-A", run.call_args[0][0])

    def test_detour_is_part_of_the_advice(self):
        drive, s, price, save = fb_local.advise(self.at((0.2, 1.969), (1, 1.899), (9, 1.871)), "at", 48.3, 14.28, "DIESEL", self.line, self.NOW)
        self.assertEqual((drive, s["id"]), (True, 1))
        self.assertTrue(3 < save < 4)
        drive, s, _, _ = fb_local.advise(self.at((1, 1.834), (5, 1.819), (3, 1.9)), "at", 48.3, 14.28, "DIESEL", self.line, self.NOW)
        self.assertEqual((drive, s["id"]), (False, 0))
        self.assertIsNone(fb_local.advise(self.at((1, 1.8), (2, 1.7)), "at", 48.3, 14.28, "DIESEL", self.line, self.NOW))

    def test_german_price_from_before_the_tax_cut_ended_does_not_count(self):
        p, cut = {"source": "tankerkoenig", "checked_at": "2026-12-31T22:00:00+00:00"}, fb_local.DE_TAX_CUT_END
        self.assertTrue(fb_local.official("de", {}, p, cut.replace(hour=22, minute=59)))
        self.assertFalse(fb_local.official("de", {}, p, cut))
        self.assertTrue(fb_local.official("de", {}, dict(p, checked_at=cut.isoformat()), cut))

    def test_only_official_and_recent_prices_count(self):
        ago = lambda h: datetime.fromtimestamp(self.NOW.timestamp() - h * 3600, timezone.utc).isoformat()
        self.assertTrue(fb_local.official("de", {}, {"source": "tankerkoenig", "checked_at": ago(6)}, self.NOW))
        self.assertFalse(fb_local.official("de", {}, {"source": "tankerkoenig", "checked_at": ago(13)}, self.NOW))
        self.assertFalse(fb_local.official("de", {"source": "anwb.nl"}, {}, self.NOW))
        self.assertFalse(fb_local.official("fr", {"source": "data.economie.gouv.fr"}, {"updated_at": ago(100)}, self.NOW))
        self.assertTrue(fb_local.official("it", {"source": "mimit.gov.it"}, {"updated_at": ago(160)}, self.NOW))
        self.assertFalse(fb_local.official("it", {"source": "mimit.gov.it"}, {"updated_at": ago(170)}, self.NOW))
        self.assertFalse(fb_local.official("pt", {"source": "dgeg.gov.pt"}, {"updated_at": ago(80)}, self.NOW))
        self.assertFalse(fb_local.official("se", {"source": "bensinpriser.nu"}, {"updated_at": ago(1)}, self.NOW))

    def test_italian_typo_price_never_wins(self):
        rows = self.at((0.2, 2.13), (1, 1.80), (3, 2.12), (4, 2.13), (5, 2.14))
        for s in rows:
            s["source"], s["prices"][0]["updated_at"] = "mimit.gov.it", "2026-12-22T08:00:00+00:00"
        self.assertEqual(fb_local.advise(rows, "it", 48.3, 14.28, "DIESEL", self.line, self.NOW)[1]["id"], 0)

    def test_every_advice_language_has_every_string(self):
        for c in fb_local.ADVICE_CC:
            lang = fb_local.sp.COUNTRIES[c]["lang"]
            self.assertEqual(set(fb_local.ADVICE[lang]), set(fb_local.ADVICE["en"]))
            self.assertIn(lang, fb_daily.TEXTS)
            for a in fb_local.ADVICE.values():
                self.assertTrue(c == "at" or c in a["age"])
        self.assertEqual([fb_local.comment_lang(x) for x in ("Lyon, France", "Bologna, Italia", "Braga, Portugal")], ["fr", "it", "pt"])

    def test_reply_and_post_give_one_station_per_fuel_and_a_town_link(self):
        doc = json.dumps({"stations": self.at((-9, 1.95), (-1, 1.99), (0, 1.969), (1, 1.899), (9, 1.871))})
        get = lambda url, dest=None, timeout=30: doc if url.endswith("/at.json") else self.route(1) if url.startswith(fb_local.ROUTER) else None
        txt = fb_local.answer_for("Linz", "at", get, lang="de")
        self.assertIn("Umweg eingerechnet", txt)
        self.assertIn("/?at=", txt)
        self.assertEqual(txt.count("Diesel:"), 1)
        text, key, link, lang = fb_local.advice_post(get, [], date(2026, 12, 25))
        self.assertEqual((key, lang), ("at-linz", "de"))
        self.assertIsNone(fb_local.advice_post(get, [{"date": "2026-12-20", "format": "spotlight", "key": "at-linz"}], date(2026, 12, 25)))
        self.assertEqual(set(fb_local.NO_TOWN), set(fb_local.REPLY))


class NewCountries(unittest.TestCase):
    """IT, PL and BE are answered like the older countries; a country file is downloaded once per run."""

    def mk(self, city, n=6, cur="EUR"):
        now = datetime.now(timezone.utc).isoformat()
        sts = [station(i, city, 50.0 + i * 0.005, 10.0, 1.8 + i * 0.01, 2.0 + i * 0.01) for i in range(n)]
        for st in sts:
            for pr in st["prices"]:
                pr["updated_at"], pr["currency"] = now, cur      # PL and IT quote only dated prices; PL prices are in PLN
        return json.dumps({"stations": sts})

    def fetcher(self, files, calls):
        def f(url, dest=None, timeout=30):
            calls.append(url)
            for k, v in files.items():
                if url.endswith("/" + k + ".json"):
                    return v
            return None
        return f

    def test_comments_naming_pl_it_be_are_matched(self):
        self.assertEqual(fb_local.match_comment("Warszawa, Polska"), ("Warszawa", "pl"))
        self.assertEqual(fb_local.match_comment("Roma, Italia"), ("Roma", "it"))
        self.assertEqual(fb_local.match_comment("Gent, Belgium"), ("Gent", "be"))

    def test_answers_for_each_new_country(self):
        for name, cc in (("Warszawa", "pl"), ("Roma", "it"), ("Gent", "be")):
            calls = []
            txt = fb_local.answer_for(name, cc, self.fetcher({cc: self.mk(name, cur="PLN" if cc == "pl" else "EUR"), "meta": json.dumps({"countries": [{"country": cc.upper(), "grade": "C"}]})}, calls), grades={cc: "C"})
            self.assertIn(f"within 10 km of {name}", txt or "", cc)
            self.assertIn(f"/{cc}/", txt)

    def test_belgian_french_town_is_found_on_the_same_file(self):
        txt = fb_local.answer_for("Liège", "be", self.fetcher({"be": self.mk("Liège")}, []), grades={"be": "C"})
        self.assertIn("within 10 km of Li", txt or "")

    def test_one_download_per_file(self):
        calls, cache = [], {}
        f = self.fetcher({"pl": self.mk("Warszawa")}, calls)
        for _ in range(3):
            fb_local.answer_for("Warszawa", "pl", f, grades={"pl": "C"}, cache=cache)
        self.assertEqual(len([c for c in calls if c.endswith("/pl.json")]), 1)


class Graph_(unittest.TestCase):
    def test_verify_refuses_wrong_page(self):
        with self.assertRaises(fb_graph.GraphError):
            fb_graph.verify_page("1", "tok", call_fn=lambda *a, **k: {"id": "2", "name": "Someone Else"})
        with self.assertRaises(fb_graph.GraphError):
            fb_graph.verify_page("1", "tok", call_fn=lambda *a, **k: {"id": "1", "name": "A Person"})
        self.assertEqual(fb_graph.verify_page("1", "tok", call_fn=lambda *a, **k: {"id": "1", "name": "Euro Fuel Prices"}), "Euro Fuel Prices")


class Bot(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.log, self.rep = Path(self.tmp.name) / "post_log.csv", Path(self.tmp.name) / "replied.csv"
        self.saved = (fb_daily.LOG, fb_bot.LOG, fb_bot.REPLIED, dict(os.environ))
        fb_daily.LOG = fb_bot.LOG = self.log
        fb_bot.REPLIED = self.rep
        os.environ["FB_PAGE_ID"], os.environ["FB_PAGE_TOKEN"] = "1", "tok"

    def tearDown(self):
        fb_daily.LOG, fb_bot.LOG, fb_bot.REPLIED = self.saved[:3]
        os.environ.clear()
        os.environ.update(self.saved[3])
        self.tmp.cleanup()

    def test_no_credentials_means_quiet_noop(self):
        os.environ.pop("FB_PAGE_TOKEN")
        g = Graph()
        self.assertEqual(fb_bot.run_post(False, g, date(2026, 11, 20)), 0)
        self.assertEqual(g.posts, [])

    def test_post_once_and_log(self):
        g = Graph()
        orig = fb_daily.build
        fb_daily.build = lambda today, out, audience=None, download=True, force=None, nolink=False: ({"skip": "already posted today"} if any(
            r["date"] == today.isoformat() for r in fb_daily.read_log()) else
            {"text": "hello", "image_url": "https://x/y.png", "format": "feature", "key": "k", "date": today.isoformat()})
        try:
            fb_bot.run_post(False, g, date(2026, 11, 20))
            fb_bot.run_post(False, g, date(2026, 11, 20))     # second run the same day: nothing new
        finally:
            fb_daily.build = orig
        self.assertEqual(len(g.posts), 1)
        self.assertIn("123_456", self.log.read_text(encoding="utf-8"))

    def test_i12_a_post_already_on_the_page_is_logged_not_repeated(self):
        class G(Graph):
            def photo_posted_on(self, pid, tok, day):
                return "123_777" if day == "2026-11-20" else ""
        g = G()
        orig = fb_daily.build
        fb_daily.build = lambda today, out, audience=None, download=True, force=None, nolink=False: (
            {"text": "hello", "image_url": "https://x/y.png", "format": "feature", "key": "k", "date": today.isoformat()})
        try:
            fb_bot.run_post(False, g, date(2026, 11, 20))
            self.assertEqual(g.posts, [])                                  # nothing new posted
            self.assertIn("123_777", self.log.read_text(encoding="utf-8"))  # the log row that was lost is back
            fb_bot.run_post(False, g, date(2026, 11, 21))                  # another day: posts normally
        finally:
            fb_daily.build = orig
        self.assertEqual(len(g.posts), 1)

    def test_i12_feed_check_only_counts_todays_photo_posts(self):
        feed = {"data": [{"id": "a", "created_time": "2026-11-20T16:00:05+0000", "status_type": "added_video"},
                         {"id": "b", "created_time": "2026-11-19T16:00:05+0000", "status_type": "added_photos"},
                         {"id": "c", "created_time": "2026-11-20T16:01:00+0000", "status_type": "added_photos"}]}
        self.assertEqual(fb_graph.photo_posted_on("1", "t", "2026-11-20", call_fn=lambda *a, **k: feed), "c")
        self.assertEqual(fb_graph.photo_posted_on("1", "t", "2026-11-18", call_fn=lambda *a, **k: feed), "")

    def test_replies_once_per_comment_and_never_to_the_page(self):
        self.log.write_text("date,format,key,post_id\n2026-11-21,local-ask,local-ask,123_456\n", encoding="utf-8")
        g = Graph([{"id": "c1", "message": "Hamburg, Germany", "from": {"id": "42"}},
                   {"id": "c2", "message": "thanks!", "from": {"id": "43"}},
                   {"id": "c3", "message": "Hamburg", "from": {"id": "1"}}])        # from the Page itself
        fb_bot.run_replies(False, g, fetch, date(2026, 11, 22))
        fb_bot.run_replies(False, g, fetch, date(2026, 11, 22))                      # second pass: all comments already handled
        self.assertEqual([r[0] for r in g.replies], ["c1"])
        self.assertIn("within 10 km of Hamburg", g.replies[0][1])
        self.assertIn("Another town? Just comment it.", g.replies[0][1])             # keeps the conversation going
        self.assertEqual(g.likes, ["c1", "c2"])                                      # the Page likes what it reads, never its own comment, once

    def test_daily_reply_cap_counts_replied_rows_of_today(self):
        self.log.write_text("date,format,key,post_id\n2026-11-21,local-ask,local-ask,123_456\n", encoding="utf-8")
        rows = "".join(f"x{i},2026-11-22,replied\n" for i in range(fb_bot.MAX_REPLIES_PER_DAY - 1)) + "y,2026-11-21,replied\nz,2026-11-22,no-match\n"
        fb_bot.REPLIED.write_text("comment_id,date,outcome\n" + rows, encoding="utf-8")
        self.assertEqual(fb_bot.replied_on(date(2026, 11, 22)), fb_bot.MAX_REPLIES_PER_DAY - 1)
        g = Graph([{"id": "c1", "message": "Hamburg, Germany", "from": {"id": "42"}}, {"id": "c2", "message": "Hamburg", "from": {"id": "43"}}])
        fb_bot.run_replies(False, g, fetch, date(2026, 11, 22))
        self.assertEqual([r[0] for r in g.replies], ["c1"])                          # one left of today's budget, the second waits for tomorrow

    def test_every_recent_post_is_read_not_only_the_saturday_ask(self):
        self.log.write_text("date,format,key,post_id\n2026-11-21,weekly-video,2026-W46,777\n2026-11-10,ranking,europe,555\n", encoding="utf-8")
        seen = []

        class G(Graph):
            def get_comments(self, post_id, tok):
                seen.append(post_id)
                return []
        fb_bot.run_replies(False, G(), fetch, date(2026, 11, 22))
        self.assertEqual(seen, ["777"])                                              # a video from yesterday yes, a post from 12 days ago no


if __name__ == "__main__":
    unittest.main()


class LogHeaderRepair(unittest.TestCase):
    def test_old_three_column_header_is_repaired_so_post_ids_are_read(self):
        import tempfile
        from pathlib import Path
        import fb_bot as bot
        import fb_daily as daily
        d = Path(tempfile.mkdtemp())
        log = d / "post_log.csv"
        log.write_text("date,format,key\n2026-11-11,intro,intro\n2026-11-15,ranking,europe,123_456\n", encoding="utf-8")
        old, old2 = bot.LOG, daily.LOG
        bot.LOG = daily.LOG = log
        try:
            bot._fix_header()
            rows = daily.read_log()
        finally:
            bot.LOG, daily.LOG = old, old2
        self.assertEqual(rows[1].get("post_id"), "123_456")      # was None: replies "found no recent post"
        self.assertFalse(rows[0].get("post_id"))


class BotOnlyCountries(unittest.TestCase):
    def test_norway_answer_links_the_map_and_marks_chain_prices(self):
        st = {"brand": "CIRCLE K", "address": "Vei 1", "city": "Oslo", "chain_price": True}
        found = {"P95": [(20.97, st)], "DIESEL": []}
        text = fb_local.local_text("no", {"slug": "oslo"}, found, "Here are the cheapest stations within 10 km of Oslo:")
        self.assertIn("https://eurofuelprices.com/", text)
        self.assertNotIn("/no/oslo", text)                      # no town page exists for bot-only countries
        self.assertIn("20,97", text.replace(".", ","))
        self.assertIn("*", text)                                # chain price marked
        self.assertIn("list price", text)


class ReplyLanguage(unittest.TestCase):
    def test_language_follows_the_country_word_of_the_comment(self):
        self.assertEqual(fb_local.comment_lang("Wien, Österreich"), "de")
        self.assertEqual(fb_local.comment_lang("Malmö, Sverige"), "sv")
        self.assertEqual(fb_local.comment_lang("Oslo, Norge"), "nb")
        self.assertEqual(fb_local.comment_lang("Helsinki, Suomi"), "fi")
        self.assertEqual(fb_local.comment_lang("Hamburg, Germany"), "en")        # an English country name gets English
        self.assertEqual(fb_local.comment_lang("Hamburg"), "en")
        for lang in fb_local.REPLY:                                              # every language has every string
            self.assertEqual(set(fb_local.REPLY[lang]), set(fb_local.REPLY["en"]), lang)

    def test_german_reply_text(self):
        st = {"brand": "ARAL", "address": "Weg 1", "city": "Wien"}
        found = {"P95": [(1.5, st)], "DIESEL": [(1.7, st)]}
        t = fb_local.local_text("de", {"slug": "hamburg"}, found, "x", "B", "de")
        self.assertIn("Benzin 95", t)
        self.assertIn("Zapfsäule", t)
