"""Which German stations stand on the motorway (they get the higher maximum price). Sets station["motorway"] to True or False;
a station without the key is unknown (null) and is never compared against the lower cap alone.

Source of seed/de_rest_areas.csv: Bundesamt für Logistik und Mobilität (BALM), "Daten zu bewirtschafteten Rastanlagen an Bundesautobahnen",
as of September 2023, Datenlizenz Deutschland - Namensnennung - Version 2.0 (www.govdata.de/dl-de/by-2-0), converted to UTF-8.
Manual corrections: seed/de_motorway_overrides.json {"<station id>": true | false}; they win and survive a new list.
shortcut: the list is a selection from 2023, newer service areas stay unknown; refresh the file when BALM publishes a new one.
"""
import csv
import json
import math
import re
from pathlib import Path

SEED = Path(__file__).parent / "seed"
RADIUS_M = 400
# being near a service area is not enough (a town filling station can be 300 m away): the name or address must also say motorway
HINT = re.compile(r"autobahn|\bBAB\b|\bBAT\b|raststätte|rasthof|rastanlage|\bA ?\d{1,3}\b|serways", re.I)


def _norm(text):
    return " ".join(re.sub(r"[^a-zäöüß ]", " ", text.lower().replace("-", " ")).split())


def load_areas(path=SEED / "de_rest_areas.csv"):
    with open(path, encoding="utf-8") as f:
        return [(float(r["Y_Achse_WGS84"].replace(",", ".")), float(r["X_Achse_WGS84"].replace(",", ".")),
                 _norm(re.sub(r"\(.*|\b(Nord|Süd|Ost|West|TR)\b", "", r["Name_Rastanlage"]).replace("-", " ")))
                for r in csv.DictReader(f, delimiter=";")]


def classify(station, areas):
    """True, False or None."""
    text = " ".join(str(station.get(k) or "") for k in ("name", "brand", "address"))
    if "autohof" in text.lower():
        return False
    lat, lon = station.get("lat"), station.get("lon")
    if lat is None or lon is None:
        return None
    hinted, plain = bool(HINT.search(text)), _norm(text)
    for alat, alon, name in areas:
        if abs(alat - lat) < 0.004 and math.hypot((alat - lat) * 111320, (alon - lon) * 111320 * math.cos(math.radians(lat))) <= RADIUS_M:
            if hinted or (len(name) >= 4 and name in plain):
                return True
    return None


def flag(stations, areas=None, overrides=None):
    areas = load_areas() if areas is None else areas
    if overrides is None:
        overrides = json.loads((SEED / "de_motorway_overrides.json").read_text(encoding="utf-8"))
    for s in stations:
        m = overrides.get(s.get("id"), classify(s, areas))
        if m is None:
            s.pop("motorway", None)
        else:
            s["motorway"] = bool(m)
    return stations
