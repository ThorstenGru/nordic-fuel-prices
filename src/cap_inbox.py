"""Workflow helper (.github/workflows/cap.yml).

    python src/cap_inbox.py import <file.csv> ... [--accept-jump]   every file is tried; one bad file does not block the others
    python src/cap_inbox.py check                                   exit 1 (GitHub mails the owner) when a maximum price is missing
"""
import json
import sys
from datetime import date, datetime, timezone

import cap_import

FIRST = date(2027, 1, 5)                                   # first publication
HOLIDAYS = {date(2027, 3, 26), date(2027, 3, 29)}          # nationwide, without a publication, while the cap runs


def missing(store: dict, now: datetime):
    """Why the owner should look, or None. Meant to run in the evening, after the day's publication."""
    local = now.astimezone(cap_import.BERLIN)
    day = local.date()
    if day < FIRST or now >= datetime.fromisoformat(store["end"].replace("Z", "+00:00")):
        return None
    if now >= datetime(2027, 1, 6, 11, tzinfo=timezone.utc):
        if not store.get("enabled"):
            return 'the display is off: set "enabled": true in web/de_price_cap.json'
        if not cap_import.current(store, now):
            return "no valid maximum price"
    if day.weekday() < 5 and day not in HOLIDAYS and not any(r["published_on"] >= day.isoformat() for r in store["caps"]):
        return f"no new value published on {day:%d.%m.%Y}"
    return None


def main(argv):
    if argv[:1] == ["check"]:
        why = missing(json.loads(cap_import.STORE.read_text(encoding="utf-8")), datetime.now(timezone.utc))
        if why:
            print(f"::error::Spritpreisdeckel: {why}. Upload the CSV to inbox/ (see inbox/README.md).")
        return 1 if why else 0
    jump = [a for a in argv if a == "--accept-jump"]
    bad = 0
    for f in (a for a in argv[1:] if not a.startswith("--")):
        try:
            print(f)
            cap_import.main([f, *jump])
        except (OSError, ValueError, KeyError) as e:
            bad = 1
            print(f"::error file={f}::rejected: {e}")
    return bad


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
