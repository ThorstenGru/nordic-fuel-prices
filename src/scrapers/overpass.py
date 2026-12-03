"""One door to the public Overpass mirrors for every scraper.

About 14 countries ask Overpass for their fuel stations in the same run from one IP. Without a shared limit they hit the mirrors at once
and get 429/504. Here at most MAX_CONCURRENT requests are in flight and two requests start at least MIN_GAP_S apart; a failed mirror is
skipped and the next one tried. Returns the elements, or None when every mirror failed (the caller keeps its own fallback)."""
import asyncio
import time
from typing import Any, Dict, List, Optional, Sequence

import aiohttp

MIRRORS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]
UA = {"User-Agent": "EuroFuelPrices/1.0 (+https://eurofuelprices.com)"}
MAX_CONCURRENT = 2
MIN_GAP_S = 1.0
RETRY_SLEEP_S = 8

_gates: Dict[int, Any] = {}   # per event loop (each test and each run has its own): [semaphore, lock, time of the last start]


def _gate() -> list:
    loop = asyncio.get_running_loop()
    g = _gates.get(id(loop))
    if g is None:
        _gates.clear()   # an old loop is gone; keep only the current one
        g = _gates[id(loop)] = [asyncio.Semaphore(MAX_CONCURRENT), asyncio.Lock(), 0.0]
    return g


async def overpass_elements(session: aiohttp.ClientSession, query: str, label: str, mirrors: Optional[Sequence[str]] = None,
                            passes: int = 2, timeout_s: int = 100) -> Optional[List[Dict[str, Any]]]:
    sem, lock, _ = g = _gate()
    for url in list(mirrors or MIRRORS) * passes:   # two passes: the public mirrors answer 429/504 under load
        async with sem:
            async with lock:                         # spacing of request starts
                wait = MIN_GAP_S - (time.monotonic() - g[2])
                if wait > 0:
                    await asyncio.sleep(wait)
                g[2] = time.monotonic()
            try:
                async with session.post(url, data={"data": query}, headers=UA, timeout=aiohttp.ClientTimeout(total=timeout_s)) as r:
                    if r.status == 200:
                        return (await r.json(content_type=None)).get("elements", [])
                    print(f"[{label}] overpass {url}: HTTP {r.status}")
            except Exception as e:  # noqa: BLE001
                print(f"[{label}] overpass {url}: {type(e).__name__}: {e}")
        await asyncio.sleep(RETRY_SLEEP_S)           # outside the semaphore: a slow mirror does not hold other countries up
    return None
