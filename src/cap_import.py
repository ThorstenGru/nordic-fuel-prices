"""Official maximum fuel prices for Germany (MTS-K data set "Spritpreisdeckel"): check a downloaded CSV and add it to web/de_price_cap.json.

    python src/cap_import.py <file.csv> [--accept-jump]

Every version is kept, none is overwritten; test data (start in the year 2200) is never stored. The page picks the value valid at the moment
(web/de2027.js) and shows nothing while "enabled" is false.
shortcut: the file is downloaded by hand from the Mobilithek portal, fetch it on a schedule once the subscription is approved.
"""
import csv, io, json, sys
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path
from zoneinfo import ZoneInfo

BERLIN = ZoneInfo("Europe/Berlin")
FIRST_VALID = datetime(2027, 1, 6, 12, tzinfo=BERLIN)
FUELS = ("e5", "e10", "diesel")
COLUMNS = ["veroeffentlicht_am", "gueltig_ab"] + [
    f"hoechstpreis_{p}{f}" for p in ("", "bat_") for f in FUELS]

@dataclass(frozen=True)
class Cap:
    published_on: date
    valid_from: datetime        # UTC
    regular: dict               # Sorte -> Zehntelcent
    motorway: dict              # Sorte -> Zehntelcent
    is_test: bool
    warnings: tuple

def mills(text: str) -> int:
    try:
        value = Decimal(text.strip()) * 1000
    except InvalidOperation:
        raise ValueError(f"keine Zahl: {text}")
    if value != value.to_integral_value():
        raise ValueError(f"zu viele Nachkommastellen: {text}")
    return int(value)

def parse(raw: bytes) -> list[Cap]:
    reader = csv.DictReader(io.StringIO(raw.decode("utf-8-sig")))
    missing = set(COLUMNS) - set(reader.fieldnames or [])
    if missing:
        raise ValueError(f"Spalten fehlen: {sorted(missing)}")
    caps = []
    for row in reader:
        if any(not (row[c] or "").strip() for c in COLUMNS):
            raise ValueError("unvollständige Zeile")
        published = date.fromisoformat(row["veroeffentlicht_am"].strip())
        start = datetime.fromisoformat(row["gueltig_ab"].strip())
        if start.tzinfo is None:
            raise ValueError("gueltig_ab ohne Zeitzone")
        local = start.astimezone(BERLIN)
        regular = {f: mills(row[f"hoechstpreis_{f}"]) for f in FUELS}
        motorway = {f: mills(row[f"hoechstpreis_bat_{f}"]) for f in FUELS}
        lead = (local.date() - published).days
        is_test = start < FIRST_VALID or lead > 14
        warnings = []
        if not is_test:
            if any(not 1200 <= p <= 3500 for p in regular.values()) or any(not regular[f] <= motorway[f] <= 4000 for f in FUELS):
                raise ValueError("Höchstpreis außerhalb 1,20 bis 3,50 EUR")
            if lead < 1 or lead > 5:
                warnings.append("ungewöhnlicher Vorlauf")
            if (local.hour, local.minute) != (12, 0):
                warnings.append("Beginn nicht 12:00 Ortszeit")
            if any(motorway[f] - regular[f] != 350 for f in FUELS):
                warnings.append("Autobahnaufschlag nicht 35 ct")
        caps.append(Cap(published, start.astimezone(timezone.utc),
                        regular, motorway, is_test, tuple(warnings)))
    if not caps:
        raise ValueError("keine Datenzeile")
    return caps

def cap_at(caps: list[Cap], moment: datetime, end: datetime):
    """Gültiger Höchstpreis zum Zeitpunkt; end = Ende der Verordnung (exklusiv)."""
    if moment >= end:
        return None
    live = [c for c in caps if not c.is_test and c.valid_from <= moment]
    return max(live, key=lambda c: (c.valid_from, c.published_on), default=None)

def status(price: int, regular_cap: int, motorway_cap: int, motorway) -> str:
    """motorway: True, False oder None (unbekannt)."""
    if price <= regular_cap:
        return "within"
    if motorway is False or price > motorway_cap:
        return "above"
    return "within" if motorway else "unknown"


STORE = Path(__file__).resolve().parents[1] / "web" / "de_price_cap.json"
MAX_JUMP = 250                  # Zehntelcent gegenüber dem vorigen Wert: darüber nur mit --accept-jump


def add(store: dict, caps: list[Cap], accept_jump: bool = False) -> int:
    """Neue Fassungen anhängen; gibt die Zahl der neuen zurück. ValueError bei einem zu großen Sprung."""
    new, first, clean = 0, not store["caps"], True
    for c in sorted((c for c in caps if not c.is_test), key=lambda c: c.valid_from):
        row = {"published_on": c.published_on.isoformat(), "valid_from": c.valid_from.strftime("%Y-%m-%dT%H:%M:%SZ"), "regular": c.regular, "motorway": c.motorway}
        if row in store["caps"]:
            continue
        old = max((r for r in store["caps"] if r["valid_from"] <= row["valid_from"]), key=lambda r: (r["valid_from"], r["published_on"]), default=None)
        if old and not accept_jump and any(abs(c.regular[f] - old["regular"][f]) > MAX_JUMP for f in FUELS):
            raise ValueError("Änderung über 25 ct: prüfen, dann --accept-jump")
        store["caps"].append(row)
        new += 1
        clean = clean and not c.warnings
    # The first official value switches the display on (owner's approval 2026-12-30). Only the first one: "enabled": false set later stays off.
    # shortcut: a first file with warnings stays off until someone sets "enabled": true by hand; the evening check mails about it.
    if first and new and clean:
        store["enabled"] = True
    return new


STALE = timedelta(days=7)


def current(store: dict, moment: datetime):
    """Die zum Zeitpunkt geltende Fassung aus der gespeicherten Datei, oder None (gleiche Regel wie web/de2027.js)."""
    if not store.get("enabled") or moment >= datetime.fromisoformat(store["end"].replace("Z", "+00:00")):
        return None
    live = [(datetime.fromisoformat(r["valid_from"].replace("Z", "+00:00")), r["published_on"], r) for r in store["caps"]]
    live = [x for x in live if x[0] <= moment]
    if not live:
        return None
    start, _, row = max(live, key=lambda x: (x[0], x[1]))
    return row if moment - start < STALE else None


def below_mills(store: dict, station: dict, price: dict):
    """Zehntelcent unter dem Höchstpreis, der beim Lesen des Preises galt; None, wenn kein Vergleich möglich ist oder der Preis darüber liegt
    (eine Markierung "darüber" wird bewusst nicht gezeigt, siehe docs/de-2027-inventory.md)."""
    fuel = str(price.get("fuel_type", "")).lower()
    read = price.get("checked_at") or price.get("updated_at")
    if fuel not in FUELS or not read:
        return None
    row = current(store, datetime.fromisoformat(str(read).replace("Z", "+00:00")))
    if not row:
        return None
    cap = row["motorway" if station.get("motorway") else "regular"][fuel]
    d = cap - round(float(price["price"]) * 1000)
    return d if d >= 0 else None


def main(argv: list[str]) -> int:
    files = [a for a in argv if not a.startswith("--")]
    if len(files) != 1:
        print(__doc__)
        return 2
    caps = parse(Path(files[0]).read_bytes())
    store = json.loads(STORE.read_text(encoding="utf-8"))
    new = add(store, caps, "--accept-jump" in argv)
    for c in caps:
        print(c.valid_from.isoformat(), "TEST, nicht gespeichert" if c.is_test else c.regular, *c.warnings)
    if new:
        STORE.write_text(json.dumps(store, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{new} neu")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
