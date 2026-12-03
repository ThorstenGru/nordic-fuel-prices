import asyncio
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from scrapers import overpass as op  # noqa: E402
from scrapers.norway import NorwayScraper  # noqa: E402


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
    def __init__(self, answers):
        self.answers, self.urls, self.live, self.peak = list(answers), [], 0, 0

    def post(self, url, **kw):
        self.urls.append(url)
        outer = self

        class Ctx:
            async def __aenter__(s):
                outer.live += 1
                outer.peak = max(outer.peak, outer.live)
                await asyncio.sleep(0.01)
                return FakeResp(*outer.answers.pop(0)) if outer.answers else FakeResp(200, {"elements": []})

            async def __aexit__(s, *a):
                outer.live -= 1
                return False
        return Ctx()


class SharedOverpass(unittest.TestCase):
    def setUp(self):
        self.saved = (op.RETRY_SLEEP_S, op.MIN_GAP_S)
        op.RETRY_SLEEP_S, op.MIN_GAP_S = 0, 0

    def tearDown(self):
        op.RETRY_SLEEP_S, op.MIN_GAP_S = self.saved

    def test_next_mirror_after_a_failure(self):
        s = FakeSession([(429, {}), (200, {"elements": [{"id": 1}]})])
        self.assertEqual(asyncio.run(op.overpass_elements(s, "q", "T", ["a", "b"])), [{"id": 1}])
        self.assertEqual(s.urls, ["a", "b"])

    def test_none_when_every_mirror_fails(self):
        s = FakeSession([(504, {})] * 4)
        self.assertIsNone(asyncio.run(op.overpass_elements(s, "q", "T", ["a", "b"])))
        self.assertEqual(len(s.urls), 4)   # two passes over two mirrors

    def test_at_most_max_concurrent_requests_at_once(self):
        s = FakeSession([])

        async def go():
            await asyncio.gather(*(op.overpass_elements(s, "q", "T", ["a"]) for _ in range(8)))
        asyncio.run(go())
        self.assertLessEqual(s.peak, op.MAX_CONCURRENT)
        self.assertEqual(len(s.urls), 8)


class NorwayOsmIds(unittest.TestCase):
    """S-6: a node and a way with the same number are two stations; the first keeps its old id."""
    def test_collision(self):
        sc = NorwayScraper.__new__(NorwayScraper)
        els = [{"type": "node", "id": 5, "lat": 60.0, "lon": 10.0, "tags": {"name": "A"}},
               {"type": "way", "id": 5, "center": {"lat": 61.0, "lon": 11.0}, "tags": {"name": "B"}},
               {"type": "node", "id": 5, "lat": 60.0, "lon": 10.0, "tags": {"name": "A"}}]   # true duplicate
        out = sc._parse_osm(els)
        self.assertEqual([x["id"] for x in out], ["no_osm_5", "no_osm_w5"])


if __name__ == "__main__":
    unittest.main()
