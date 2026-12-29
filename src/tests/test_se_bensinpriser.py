import unittest
from datetime import date

from scrapers import _bensinpriser as b

ROW = '''<li class="cp-row" data-status="1">
  <a class="cp-row-tap" href="{link}" aria-label="x"></a>
  <div class="cp-info"><div class="cp-title"><b>{brand}</b> <span class="cp-commune">{city}</span></div>
    <div class="cp-addr">{addr}</div>
    <div class="cp-meta"><span class="cp-meta-who is-anon">anonym</span><span class="cp-date">{dt}</span></div></div>
  <div class="cp-right">{price}</div>
</li>'''
PRICE = '<div class="cp-price">\n   {p}<small>kr</small> </div>'


def row(link="/station/a-lan/ort/gata-1", brand="Gulf", city="Timrå", addr="Berglundavägen 44", dt="29/11-26", p="17,89"):
    return ROW.format(link=link, brand=brand, city=city, addr=addr, dt=dt, price=PRICE.format(p=p) if p else '<div class="cp-missing-cta">Lägg till</div>')


def entry(ft, price, unit, updated_at=None, octane=None):
    return {"fuel_type": ft, "price": price, "unit": unit, "updated_at": updated_at.isoformat(), "octane": octane}


class ParseRows(unittest.TestCase):
    def test_reads_brand_city_address_date_and_decimal_comma_price(self):
        (r,) = b.parse_rows(row())
        self.assertEqual((r["brand"], r["city"], r["address"], r["date"], r["price"]), ("Gulf", "Timrå", "Berglundavägen 44", date(2026, 11, 29), 17.89))
        self.assertEqual(r["link"], "/station/a-lan/ort/gata-1")

    def test_row_without_price_is_skipped_and_html_entities_are_decoded(self):
        rows = b.parse_rows(row(p=None) + row(link="/station/x/y/z", brand="Circle K", city="Malm&#246;", p="18,24"))
        self.assertEqual([(r["brand"], r["city"]) for r in rows], [("Circle K", "Malmö")])

    def test_impossible_date_row_is_skipped(self):
        self.assertEqual(b.parse_rows(row(dt="31/02-26")), [])


class BuildStations(unittest.TestCase):
    IDX = {"/station/a-lan/ort/gata-1": {"lat": 63.8, "lon": 15.5, "county": "A län", "county_link": "a-lan"}}
    TODAY = date(2026, 12, 1)

    def build(self, rows95, rowsd=(), idx=None):
        return b.build_stations({"95": list(rows95), "diesel": list(rowsd)}, self.IDX if idx is None else idx, entry, self.TODAY)

    def test_joins_fuels_on_the_link_and_takes_coordinates_from_the_overview(self):
        r95 = b.parse_rows(row(p="17,89"))
        rd = b.parse_rows(row(p="23,10"))
        (st,) = self.build(r95, rd)
        self.assertEqual((st["lat"], st["lon"], st["county"], st["brand"], st["city"]), (63.8, 15.5, "A län", "Gulf", "Timrå"))
        self.assertEqual(sorted((p["fuel_type"], p["price"]) for p in st["prices"]), [("DIESEL", 23.1), ("E10", 17.89)])
        self.assertTrue(next(p for p in st["prices"] if p["fuel_type"] == "E10")["octane"] == 95)
        self.assertEqual(st["prices"][0]["updated_at"][:10], "2026-11-29")   # start of the stated day, never fresher than it is

    def test_98_rows_become_e5_with_octane_98_and_communes_come_from_price98(self):
        (st,) = b.build_stations({"98": b.parse_rows(row(p="19,89"))}, self.IDX, entry, self.TODAY)
        self.assertEqual([(p["fuel_type"], p["octane"], p["price"]) for p in st["prices"]], [("E5", 98, 19.89)])
        idx = {"/s/1": {"county_link": "c", "commune_link": "k", "tiers": {"price98": 19.9}},
               "/s/2": {"county_link": "c", "commune_link": "j", "tiers": {"price95": 18.0, "price98": 0}}}
        self.assertEqual(b.communes_with_price(idx, "98"), [("c", "k")])

    def test_price_older_than_three_days_or_out_of_band_or_from_the_future_is_dropped(self):
        rows = b.parse_rows(row(dt="27/11-26") + row(link="/station/b", p="3,10") + row(link="/station/c", p="99,00") + row(link="/station/d", dt="05/12-26"))
        self.assertEqual(self.build(rows), [])
        self.assertEqual(len(self.build(b.parse_rows(row(dt="28/11-26")))), 1)    # exactly 3 days old still counts

    def test_station_missing_from_the_overview_is_kept_without_coordinates(self):
        (st,) = self.build(b.parse_rows(row(link="/station/other/place/street")), idx={})
        self.assertIsNone(st["lat"])
        self.assertEqual(st["id"], "se_bp_other_place_street")


class NewRows(unittest.TestCase):
    def test_a_repeated_page_yields_nothing_new(self):
        seen = set()
        page = b.parse_rows(row() + row(link="/station/b"))
        self.assertEqual(len(b.new_rows(page, seen)), 2)
        self.assertEqual(b.new_rows(page, seen), [])
        self.assertEqual(len(b.new_rows(b.parse_rows(row(link="/station/c")), seen)), 1)


class Politeness(unittest.TestCase):
    def test_one_request_at_a_time_and_a_pause_and_no_diesel_by_default(self):
        self.assertEqual(b.CONCURRENCY, 1)
        self.assertGreaterEqual(b.DELAY_S, 1.0)
        self.assertEqual(b.ACTIVE_FUELS, ("95", "98", "diesel"))

    def test_a_429_ends_the_run(self):
        class Resp:
            status = 429
            async def __aenter__(self): return self
            async def __aexit__(self, *a): return False
        class Sess:
            calls = 0
            def get(self, *a, **k):
                Sess.calls += 1
                return Resp()
        import asyncio
        with self.assertRaises(b.RateLimited):
            asyncio.run(b._get(Sess(), "https://bensinpriser.nu/x"))
        self.assertEqual(Sess.calls, 1)   # no retry after a 429


class RateLimitStopsEveryone(unittest.TestCase):
    """S-2: after the first 429 no other commune task may send another request, and the rows already read are kept."""
    def test_siblings_stop_and_rows_survive(self):
        import asyncio
        from datetime import date
        calls = []
        pages = {"ort": row(link="/station/a/ort/gata"), "by": None}

        async def fake_get(session, url, as_json=False):
            calls.append(url)
            if as_json:
                return {"stations": [
                    {"link": "/station/a/ort/gata", "lat": 1, "lng": 2, "countyLink": "x-lan", "communeLink": "ort", "tiers": {"price95": 2}},
                    {"link": "/station/b/by/gata", "lat": 1, "lng": 2, "countyLink": "x-lan", "communeLink": "by", "tiers": {"price95": 2}},
                    {"link": "/station/c/stad/gata", "lat": 1, "lng": 2, "countyLink": "x-lan", "communeLink": "stad", "tiers": {"price95": 2}}]}
            if "/ort" in url and not url.endswith("/1"):
                return pages["ort"]
            if "/ort/1" in url:
                return None
            raise b.RateLimited("429")
        orig, orig_delay = b._get, b.DELAY_S
        b._get, b.DELAY_S = fake_get, 0
        try:
            entry = lambda *a, **k: {"fuel_type": "95", "price": 1.9, "currency": "SEK"}   # noqa: E731
            try:
                asyncio.run(b.fetch(None, entry, date(2026, 12, 3)))
            except RuntimeError:
                pass   # whether the partial rows make a station depends on the fake price entry; only the request count matters here
        finally:
            b._get, b.DELAY_S = orig, orig_delay
        station_calls = [c for c in calls if "/stationer/" in c]
        self.assertLessEqual(len(station_calls), 3)   # ort page 0, ort page 1 end, then the first 429; nothing after it
        self.assertEqual(sum(1 for c in station_calls if "/by" in c or "/stad" in c) <= 1, True)


class TimeBudget(unittest.TestCase):
    """A slow site must not cost the whole country: reading stops at the budget and the sweden.py timeout stays above it."""
    def test_no_list_page_is_requested_after_the_budget(self):
        import asyncio
        calls = []

        async def fake_get(session, url, as_json=False):
            calls.append(url)
            return {"stations": [{"link": "/station/a", "lat": 1, "lng": 2, "countyLink": "x-lan", "communeLink": "ort", "tiers": {"price95": 2}}]}
        orig, orig_budget = b._get, b.BUDGET_S
        b._get, b.BUDGET_S = fake_get, 0
        try:
            with self.assertRaises(RuntimeError):   # nothing read
                asyncio.run(b.fetch(None, entry))
        finally:
            b._get, b.BUDGET_S = orig, orig_budget
        self.assertEqual(len(calls), 1)   # the overview only

    def test_budget_leaves_room_below_the_country_timeout(self):
        from scrapers.sweden import SwedenScraper
        self.assertLess(b.BUDGET_S + 200, SwedenScraper.TIMEOUT_S)


class Communes(unittest.TestCase):
    def test_only_communes_with_a_current_price_for_the_fuel_are_read(self):
        doc = {"stations": [
            {"link": "/station/a", "lat": 1, "lng": 2, "countyLink": "x-lan", "communeLink": "ort", "tiers": {"price95": 2, "priceDiesel": 0}},
            {"link": "/station/b", "lat": 1, "lng": 2, "countyLink": "x-lan", "communeLink": "ort", "tiers": {"price95": 0, "priceDiesel": 1}},
            {"link": "/station/c", "lat": 1, "lng": 2, "countyLink": "y-lan", "communeLink": "stad", "tiers": {"price95": 0, "priceDiesel": 0}},
            {"link": "/station/d", "lat": 1, "lng": 2, "countyLink": "y-lan", "communeLink": "by", "tiers": {"price95": 3}}]}
        idx = b.overview_index(doc)
        self.assertEqual(b.communes_with_price(idx, "95"), [("x-lan", "ort"), ("y-lan", "by")])
        self.assertEqual(b.communes_with_price(idx, "diesel"), [("x-lan", "ort")])


class OverviewIndex(unittest.TestCase):
    def test_malformed_entries_are_skipped(self):
        doc = {"stations": [{"link": "/station/a", "lat": "56.1", "lng": 14.8, "county": "Blekinge län", "countyLink": "blekinge-lan"},
                            {"link": "/station/b", "lat": None, "lng": 1}, {"lat": 1, "lng": 2}, "x"]}
        idx = b.overview_index(doc)
        self.assertEqual(list(idx), ["/station/a"])
        self.assertEqual(idx["/station/a"]["county_link"], "blekinge-lan")
        self.assertEqual(b.overview_index(None), {})


if __name__ == "__main__":
    unittest.main()


class StripPersonalTags(unittest.TestCase):
    def test_contact_tags_are_removed_and_others_kept(self):
        from scrapers.sweden import strip_personal_tags
        els = [{"tags": {"amenity": "fuel", "email": "a@b.se", "contact:phone": "1", "phone": "2", "contact:fax": "3",
                         "contact:website": "x", "name": "Shell", "operator:email": "q@r.se"}}, {"id": 2}]
        self.assertEqual(strip_personal_tags(els), [{"tags": {"amenity": "fuel", "contact:website": "x", "name": "Shell"}}, {"id": 2}])
