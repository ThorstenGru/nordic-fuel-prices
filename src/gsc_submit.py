"""Re-submit the sitemaps to Google Search Console once a day, so Google re-reads them even after a 404 report (free API).

Runs after the Pages deploy, only 17:00-17:14 UTC (``--force`` overrides). Needs the secret GSC_SA_KEY (service-account JSON, added as
owner of the Search Console property) and ``pip install google-auth``; without the secret it does nothing. Never fails the run.
"""
import json
import os
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone

PROPERTY = "sc-domain:eurofuelprices.com"
SITEMAPS = ["https://eurofuelprices.com/sitemap.xml", "https://eurofuelprices.com/sitemap-seo.xml"]


def main() -> int:
    now = datetime.now(timezone.utc)
    if "--force" not in sys.argv and not (now.hour == 17):
        print("gsc: outside the daily window (the chain runs every 15-30 min, so the window is wider than one run gap) - skipped")
        return 0
    key = os.environ.get("GSC_SA_KEY")
    if not key:
        print("gsc: no GSC_SA_KEY secret - skipped")
        return 0
    try:
        from google.auth.transport.requests import Request
        from google.oauth2 import service_account
        cred = service_account.Credentials.from_service_account_info(json.loads(key), scopes=["https://www.googleapis.com/auth/webmasters"])
        cred.refresh(Request())
    except Exception as e:  # noqa: BLE001 - never fatal
        print(f"gsc: auth failed, {type(e).__name__}: {e}")
        return 0
    for sm in SITEMAPS:
        url = f"https://www.googleapis.com/webmasters/v3/sites/{urllib.parse.quote(PROPERTY, safe='')}/sitemaps/{urllib.parse.quote(sm, safe='')}"
        req = urllib.request.Request(url, method="PUT", headers={"Authorization": f"Bearer {cred.token}", "Content-Length": "0"})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                print(f"gsc: {sm} submitted, HTTP {r.status}")
        except Exception as e:  # noqa: BLE001
            print(f"gsc: {sm}, {type(e).__name__}: {e}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
