"""Tell Bing/Yandex (IndexNow, free) which pages are fresh: the Europe index/border pages, corridors and the country hubs.

Runs in every scrape job and sends each URL once a day, a few per run (Bing warns against bulk "batch mode").
What was sent is kept in data/indexnow_state.json, published with the site. Never fails the deploy.
The key file is web/<KEY>.txt (public by design - IndexNow checks that it matches).
"""
import json
import re
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

from seo_pages import _prev_json

SITE = "https://eurofuelprices.com"
KEY = "9de760974b2bdc3ec308ea9adc970583"
DATA = Path(__file__).resolve().parent.parent / "data"
HUBS = ["se", "at", "de", "ch", "fr", "es", "pt", "dk", "nl", "be", "be-fr", "pl", "it"]
PER_RUN = 10   # about 200 URLs and 70 runs a day


def urls():
    out = [f"{SITE}/{cc}/" for cc in HUBS if (DATA / cc / "index.html").exists()]
    for name in ("sitemap-europe.xml", "sitemap-routes.xml"):
        sm = DATA / name
        if sm.exists():
            out += re.findall(r"<loc>([^<]+)</loc>", sm.read_text(encoding="utf-8"))
    return out


def main() -> int:
    today = datetime.now(timezone.utc).date().isoformat()
    try:
        state = json.loads(_prev_json(f"{SITE}/indexnow_state.json") or "{}")
    except ValueError:
        state = {}
    batch = [u for u in urls() if state.get(u) != today][:PER_RUN]
    if batch:
        body = json.dumps({"host": "eurofuelprices.com", "key": KEY, "keyLocation": f"{SITE}/{KEY}.txt", "urlList": batch}).encode()
        req = urllib.request.Request("https://api.indexnow.org/indexnow", data=body, headers={"Content-Type": "application/json; charset=utf-8"})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:   # 200 and 202 both mean accepted
                print(f"indexnow: {len(batch)} urls, HTTP {r.status}")
            state.update(dict.fromkeys(batch, today))
        except Exception as e:  # logged, never fatal; the same URLs are tried again next run
            print(f"indexnow: {len(batch)} urls, {type(e).__name__}: {e}")
    else:
        print("indexnow: everything already sent today")
    DATA.mkdir(exist_ok=True)
    (DATA / "indexnow_state.json").write_text(json.dumps(state, separators=(",", ":")), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
