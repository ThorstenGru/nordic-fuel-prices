import asyncio
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from scrapers import geocoder  # noqa: E402


class Resp:
    def __init__(self, status, body=None): self.status, self.body = status, body
    async def __aenter__(self): return self
    async def __aexit__(self, *a): return False
    async def json(self, content_type=None): return self.body


class Sess:
    def __init__(self, answers): self.answers, self.calls = list(answers), 0
    def get(self, *a, **k):
        self.calls += 1
        a = self.answers.pop(0) if len(self.answers) > 1 else self.answers[0]
        if isinstance(a, Exception): raise a
        return Resp(*a)


class LoadCache(unittest.TestCase):
    def load(self, answers):
        async def base(*a, **k): return "x"
        d = Path(tempfile.mkdtemp()); s = Sess(answers)
        with mock.patch.object(geocoder, "_DATA_DIR", d), mock.patch.object(geocoder, "resolve_pages_base", base), mock.patch.object(geocoder, "_CACHE_RETRY_SLEEP", 0):
            return asyncio.run(geocoder._load_cache("SE", s)), s.calls

    def test_clean_404_means_no_cache_yet(self):
        self.assertEqual(self.load([(404,)]), ({}, 1))

    def test_unreadable_is_none_not_empty(self):
        self.assertEqual(self.load([OSError("net")]), (None, 3))
        self.assertEqual(self.load([(503,)]), (None, 3))

    def test_retry_then_data(self):
        self.assertEqual(self.load([(500,), (200, {"a": {"lat": 1, "lon": 2}})])[0], {"a": {"lat": 1, "lon": 2}})


class ApplyGeocoding(unittest.TestCase):
    def test_unreadable_cache_neither_geocodes_nor_overwrites(self):
        async def none(*a, **k): return None
        saved = []
        stations = [{"id": "a", "lat": None, "lon": None}]
        with mock.patch.object(geocoder, "_load_cache", none), mock.patch.object(geocoder, "_save_cache", lambda *a: saved.append(a)):
            asyncio.run(geocoder.apply_geocoding(stations, "SE", None, key_fn=lambda s: s["id"], query_fn=lambda s: ("c", "s", "p")))
        self.assertEqual(saved, []); self.assertIsNone(stations[0]["lat"])


    def run_geo(self, cache, answer):
        async def load(*a, **k): return cache
        async def one(*a, **k): return answer
        stations = [{"id": "a", "lat": None, "lon": None}]
        with mock.patch.object(geocoder, "_load_cache", load), mock.patch.object(geocoder, "_save_cache", lambda *a: None), mock.patch.object(geocoder, "_geocode_one", one), mock.patch.object(geocoder, "_used", 0):
            asyncio.run(geocoder.apply_geocoding(stations, "SE", None, key_fn=lambda s: s["id"], query_fn=lambda s: ("c", "s", "p")))
        return stations[0]

    def test_negative_timestamped_and_retried_after_ttl(self):
        import time
        cache = {}
        self.run_geo(cache, (None, None, True))
        self.assertIsNotNone(cache["a"]["ts"])
        fresh = {"a": dict(cache["a"])}
        self.assertIsNone(self.run_geo(fresh, (1.0, 2.0, True))["lat"])        # still cached as not found
        old = {"a": {"lat": None, "lon": None, "ts": time.time() - 31 * 86400}}
        self.assertEqual(self.run_geo(old, (1.0, 2.0, True))["lat"], 1.0)      # expired: retried

    def test_non_dict_entry_does_not_raise(self):
        self.assertEqual(self.run_geo({"a": "junk"}, (3.0, 4.0, True))["lat"], 3.0)


if __name__ == "__main__":
    unittest.main()
