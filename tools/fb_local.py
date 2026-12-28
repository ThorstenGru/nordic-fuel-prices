"""Local posts: "cheapest stations within 10 km of <town>" from our own station data.

Aggregate only: the town comes from a rotating list of big towns, from the Page's aggregate follower-city insight, or from a town a
person typed into a comment on our "comment your town" post. Nothing about individuals is looked up or stored.
Countries with source grade D (community estimates) are included but always marked as estimates; prices follow the same freshness rules as the website pages.
"""
import json
import re
import statistics
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))
import seo_pages as sp  # noqa: E402
from europe_index import NAMES  # noqa: E402

SITE = "https://eurofuelprices.com"
RADIUS_KM = 10
TOP_N = 3
# countries with their own town pages and a source grade we are willing to quote
SUPPORTED = ["de", "at", "ch", "dk", "se", "no", "fi", "fr", "es", "pt", "nl", "be", "pl", "it"]   # DACH and the Nordics first (Iceland has no city field). be = Dutch names; French names are tried as be-fr (same data file)
CITIES = [("de", "Hamburg"), ("de", "Berlin"), ("de", "München"), ("de", "Köln"), ("de", "Flensburg"), ("de", "Frankfurt am Main"),
          ("dk", "København"), ("dk", "Aarhus"), ("dk", "Aalborg"), ("dk", "Odense"),
          ("se", "Stockholm"), ("se", "Göteborg"), ("se", "Malmö"), ("se", "Uppsala"), ("se", "Linköping"), ("ch", "Zürich"), ("ch", "Basel"), ("ch", "Bern"),
          ("at", "Wien"), ("at", "Graz"), ("at", "Salzburg"), ("at", "Linz"), ("at", "Innsbruck"),
          ("no", "Oslo"), ("no", "Bergen"), ("no", "Trondheim"), ("no", "Stavanger"), ("fi", "Helsinki"), ("fi", "Tampere"), ("fi", "Turku"), ("fi", "Oulu"),
          ("fr", "Paris"), ("fr", "Lyon"), ("fr", "Marseille"), ("fr", "Strasbourg"),
          ("es", "Madrid"), ("es", "Barcelona"), ("es", "Valencia"), ("es", "Sevilla"),
          ("pt", "Lisboa"), ("pt", "Porto"), ("nl", "Amsterdam"), ("nl", "Rotterdam"), ("nl", "Utrecht"),
          ("be", "Antwerpen"), ("be", "Gent"), ("pl", "Warszawa"), ("pl", "Kraków"), ("pl", "Wrocław"), ("pl", "Gdańsk"), ("it", "Roma"), ("it", "Milano"), ("it", "Napoli"), ("it", "Torino")]
COUNTRY_WORDS = {n.lower(): c for c, n in NAMES.items()}
COUNTRY_WORDS.update({"deutschland": "DE", "österreich": "AT", "oesterreich": "AT", "schweiz": "CH", "suisse": "CH", "españa": "ES", "espana": "ES",
                      "danmark": "DK", "nederland": "NL", "holland": "NL", "italia": "IT", "sverige": "SE", "norge": "NO",
                      "polska": "PL", "suomi": "FI", "finnland": "FI", "noreg": "NO", "norwegen": "NO", "schweden": "SE", "dänemark": "DK", "danemark": "DK", "belgië": "BE", "belgie": "BE", "belgique": "BE"})


# Reply language (2026-11-16): the bot answers in the language of the comment. The language is read from the country word the person wrote
# in their own language ("Wien, Österreich" -> German); an English country name or no country gives English. Unknown languages fall back to English.
NATIVE_WORDS = {
    "de": ["deutschland", "österreich", "oesterreich", "schweiz", "schweden", "dänemark", "norwegen", "finnland", "frankreich", "spanien", "italien", "polen", "niederlande", "belgien"],
    "sv": ["sverige"], "da": ["danmark"], "nb": ["norge", "noreg"], "fi": ["suomi"], "es": ["españa", "espana"], "nl": ["nederland", "belgië", "belgie"],
    "it": ["italia"], "pt": ["portugal"],                  # "Portugal" and "France" are the same word in English: most people naming a town there are locals
    "fr": ["france", "suisse", "belgique", "danemark"],
}
REPLY = {
    "en": dict(lead="Here are the cheapest stations within {km} km of {town}:", p95="Petrol 95", diesel="Diesel", ok="Prices as listed on our map; check at the pump.",
               est="Estimates from community reports, not official prices; check at the pump.", chain="* the same price at many stations of this chain, probably its list price.",
               more="More:", another="Another town? Just comment it."),
    "de": dict(lead="Hier sind die günstigsten Tankstellen im Umkreis von {km} km um {town}:", p95="Benzin 95", diesel="Diesel", ok="Preise wie auf unserer Karte; bitte an der Zapfsäule prüfen.",
               est="Schätzungen aus Community-Meldungen, keine amtlichen Preise; bitte an der Zapfsäule prüfen.", chain="* derselbe Preis an vielen Stationen dieser Kette, vermutlich der Listenpreis.",
               more="Mehr:", another="Anderer Ort? Einfach kommentieren."),
    "sv": dict(lead="Här är de billigaste stationerna inom {km} km från {town}:", p95="Bensin 95", diesel="Diesel", ok="Priser som på vår karta; kontrollera vid pumpen.",
               est="Uppskattningar från användarrapporter, inte officiella priser; kontrollera vid pumpen.", chain="* samma pris på många stationer i kedjan, troligen listpriset.",
               more="Mer:", another="En annan ort? Kommentera bara."),
    "da": dict(lead="Her er de billigste tankstationer inden for {km} km fra {town}:", p95="Benzin 95", diesel="Diesel", ok="Priser som på vores kort; tjek ved pumpen.",
               est="Skøn fra brugerrapporter, ikke officielle priser; tjek ved pumpen.", chain="* samme pris på mange stationer i kæden, sandsynligvis listeprisen.",
               more="Mere:", another="En anden by? Skriv den bare."),
    "nb": dict(lead="Her er de billigste stasjonene innen {km} km fra {town}:", p95="Bensin 95", diesel="Diesel", ok="Priser som på kartet vårt; sjekk ved pumpen.",
               est="Anslag fra brukerrapporter, ikke offisielle priser; sjekk ved pumpen.", chain="* samme pris på mange stasjoner i kjeden, trolig listeprisen.",
               more="Mer:", another="Et annet sted? Bare kommenter."),
    "fi": dict(lead="Halvimmat asemat {km} km säteellä paikasta {town}:", p95="Bensiini 95", diesel="Diesel", ok="Hinnat kuten kartallamme; tarkista pumpulta.",
               est="Arvioita käyttäjäilmoituksista, ei virallisia hintoja; tarkista pumpulta.", chain="* sama hinta monella ketjun asemalla, luultavasti listahinta.",
               more="Lisää:", another="Toinen paikkakunta? Kommentoi vain."),
    "fr": dict(lead="Voici les stations les moins chères dans un rayon de {km} km autour de {town} :", p95="Sans plomb 95", diesel="Gazole", ok="Prix comme sur notre carte ; vérifiez à la pompe.",
               est="Estimations issues de signalements d’utilisateurs, pas des prix officiels ; vérifiez à la pompe.", chain="* même prix dans de nombreuses stations de cette enseigne, probablement le prix catalogue.",
               more="Plus :", another="Une autre ville ? Commentez-la."),
    "es": dict(lead="Estas son las gasolineras más baratas en {km} km alrededor de {town}:", p95="Gasolina 95", diesel="Diésel", ok="Precios como en nuestro mapa; comprueba en el surtidor.",
               est="Estimaciones de avisos de usuarios, no precios oficiales; comprueba en el surtidor.", chain="* el mismo precio en muchas estaciones de esta cadena, probablemente su precio de lista.",
               more="Más:", another="¿Otra localidad? Solo coméntala."),
    "nl": dict(lead="Dit zijn de goedkoopste tankstations binnen {km} km van {town}:", p95="Euro 95", diesel="Diesel", ok="Prijzen zoals op onze kaart; controleer bij de pomp.",
               est="Schattingen uit meldingen van gebruikers, geen officiële prijzen; controleer bij de pomp.", chain="* dezelfde prijs bij veel stations van deze keten, waarschijnlijk de lijstprijs.",
               more="Meer:", another="Een andere plaats? Reageer maar."),
    "it": dict(lead="Ecco i distributori più economici entro {km} km da {town}:", p95="Benzina 95", diesel="Gasolio", ok="Prezzi come sulla nostra mappa; controlla alla pompa.",
               est="Stime da segnalazioni degli utenti, non prezzi ufficiali; controlla alla pompa.", chain="* stesso prezzo in molti distributori di questa catena, probabilmente il prezzo di listino.",
               more="Altro:", another="Un’altra città? Scrivila nei commenti."),
    "pt": dict(lead="Estes são os postos mais baratos num raio de {km} km de {town}:", p95="Gasolina 95", diesel="Gasóleo", ok="Preços como no nosso mapa; confirme na bomba.",
               est="Estimativas de utilizadores, não preços oficiais; confirme na bomba.", chain="* o mesmo preço em muitos postos desta cadeia, provavelmente o preço de tabela.",
               more="Mais:", another="Outra localidade? Basta comentar."),
}

NO_TOWN = {   # the person named a town and a country we cover, but we have nothing to say about it
    "en": "We couldn't find enough current prices for that place. Which larger town is nearest? Just comment the town and country.",
    "de": "Zu diesem Ort haben wir nicht genug aktuelle Preise gefunden. Welche größere Stadt liegt am nächsten? Einfach Stadt und Land kommentieren.",
    "sv": "Vi hittade inte tillräckligt med aktuella priser för den orten. Vilken större ort ligger närmast? Kommentera ort och land.",
    "da": "Vi fandt ikke nok aktuelle priser for det sted. Hvilken større by ligger nærmest? Skriv by og land.",
    "nb": "Vi fant ikke nok oppdaterte priser for det stedet. Hvilken større by ligger nærmest? Kommenter by og land.",
    "fi": "Emme löytäneet tarpeeksi ajantasaisia hintoja tälle paikkakunnalle. Mikä suurempi kaupunki on lähimpänä? Kommentoi kaupunki ja maa.",
    "fr": "Nous n’avons pas trouvé assez de prix récents pour cet endroit. Quelle grande ville est la plus proche ? Indiquez la ville et le pays.",
    "es": "No encontramos suficientes precios actuales para ese lugar. ¿Qué ciudad más grande queda más cerca? Comenta la ciudad y el país.",
    "nl": "We vonden niet genoeg actuele prijzen voor die plaats. Welke grotere plaats is het dichtstbij? Reageer met plaats en land.",
    "it": "Non abbiamo trovato abbastanza prezzi aggiornati per questa località. Qual è la città più grande più vicina? Scrivi città e paese.",
    "pt": "Não encontrámos preços atuais suficientes para essa localidade. Qual é a cidade maior mais próxima? Comente a cidade e o país.",
}

# One recommendation instead of a list, only where official prices exist. Same rule as recPick / recCheck / recOfficial in web/app.js (REC-PURE): change both.
ADVICE_CC = ("at", "de", "fr", "pt", "it")
ADV_FLOOR = {"it": 0.9}       # else 0.8 of the national median; Italian prices lie close together, so 10 % below is a typo
ADV_LITRES, ADV_BURN, ADV_ROAD, ADV_KM, ADV_MIN_SAVE, ADV_MIN_N = 50, 0.07, 1.3, 15, 2.0, 3
ADV_ROUTES, ADV_NEAR = 6, 3  # most route requests for one piece of advice; after ADV_NEAR the nearest station checked so far is the comparison (dense cities)
ROUTER = "https://valhalla1.openstreetmap.de/route?json="
ADVICE = {
    "en": dict(lead="Where to fill up from the centre of {town}:", go="{fuel}: fill up at {st}, {p}. That saves about {s} on {l} litres compared with the nearest station with an official price, detour included.",
               stay="{fuel}: stay close, {st}, {p}. Driving further isn't worth it.",
               age={"de": " (read at most 12 hours ago)", "fr": " (at most 3 days old)", "pt": " (at most 3 days old)", "it": " (at most 7 days old)"},
               src="Official price data{age}; distances are estimates. Check the price at the pump.", here="Not in the centre? Check from where you are:"),
    "de": dict(lead="So tankst du ab Zentrum {town} am sinnvollsten:", go="{fuel}: Tanke bei {st}, {p}. Das spart etwa {s} auf {l} Liter gegenüber der nächsten Tankstelle mit amtlichem Preis, Umweg eingerechnet.",
               stay="{fuel}: Bleib in der Nähe, {st}, {p}. Weiterfahren lohnt sich nicht.",
               age={"de": " (vor höchstens 12 Stunden abgerufen)", "fr": " (höchstens 3 Tage alt)", "pt": " (höchstens 3 Tage alt)", "it": " (höchstens 7 Tage alt)"},
               src="Amtliche Preisdaten{age}; Entfernungen sind geschätzt. Bitte den Preis an der Zapfsäule prüfen.", here="Nicht im Zentrum? Von deinem Standort aus prüfen:"),
    "fr": dict(lead="Où faire le plein depuis le centre de {town} :", go="{fuel} : allez chez {st}, {p}. Vous économisez environ {s} sur {l} litres par rapport à la station la plus proche avec un prix officiel, détour compris.",
               stay="{fuel} : restez à proximité, {st}, {p}. Aller plus loin n’en vaut pas la peine.",
               age={"de": " (relevées il y a 12 heures au plus)", "fr": " (3 jours au plus)", "pt": " (3 jours au plus)", "it": " (7 jours au plus)"},
               src="Données de prix officielles{age} ; distances estimées. Vérifiez le prix à la pompe.", here="Pas dans le centre ? Vérifiez depuis votre position :"),
    "it": dict(lead="Dove conviene fare il pieno partendo dal centro di {town}:", go="{fuel}: fai il pieno da {st}, {p}. Risparmi circa {s} su {l} litri rispetto al distributore più vicino con prezzo ufficiale, deviazione inclusa.",
               stay="{fuel}: resta vicino, {st}, {p}. Andare più lontano non conviene.",
               age={"de": " (rilevati al massimo 12 ore fa)", "fr": " (al massimo di 3 giorni fa)", "pt": " (al massimo di 3 giorni fa)", "it": " (al massimo di 7 giorni fa)"},
               src="Dati ufficiali sui prezzi{age}; distanze stimate. Controlla il prezzo alla pompa.", here="Non sei in centro? Controlla dalla tua posizione:"),
    "pt": dict(lead="Onde compensa abastecer a partir do centro de {town}:", go="{fuel}: abasteça em {st}, {p}. Poupa cerca de {s} em {l} litros face ao posto mais próximo com preço oficial, desvio incluído.",
               stay="{fuel}: fique por perto, {st}, {p}. Ir mais longe não compensa.",
               age={"de": " (obtidos há 12 horas, no máximo)", "fr": " (com 3 dias, no máximo)", "pt": " (com 3 dias, no máximo)", "it": " (com 7 dias, no máximo)"},
               src="Dados oficiais de preços{age}; distâncias estimadas. Confirme o preço na bomba.", here="Não está no centro? Veja a partir da sua localização:"),
}


DE_TAX_CUT_END = datetime(2026, 12, 31, 23, tzinfo=timezone.utc)   # 1 Jan 2027 00:00 in Berlin


def official(cc, s, p, now):
    """True for a price a driver can rely on: Austria's and Germany's official feeds, official prices of the last 3 days (FR, PT) or 7 days (IT: every change and at least weekly must be reported)."""
    src = str(p.get("source") or s.get("source") or "")

    def hours(iso):
        d = sp.parse_iso(iso)
        return (now - d).total_seconds() / 3600 if d else float("inf")
    if cc == "at":
        return src.lower().startswith(("e-control", "econtrol"))
    if cc == "de":
        d = sp.parse_iso(p.get("checked_at"))
        return src == "tankerkoenig" and hours(p.get("checked_at")) <= 12 and not d < DE_TAX_CUT_END <= now   # a price read before the tax cut ended is no longer true
    if cc == "fr":
        return "economie.gouv.fr" in src and hours(p.get("updated_at")) <= 72
    if cc == "pt":
        return src == "dgeg.gov.pt" and hours(p.get("updated_at")) <= 72
    if cc == "it":
        return src == "mimit.gov.it" and hours(p.get("updated_at")) <= 168
    return False


class RouterDown(Exception):
    """No road distances: give no advice (the caller falls back to the plain list)."""


def road_km(fetch, lat, lon, s):
    """One-way km by road, inf when the trip needs a toll road or ferry. There and back in one request: some bridges only charge in one direction."""
    a, b = {"lat": round(lat, 3), "lon": round(lon, 3)}, {"lat": round(float(s["lat"]), 3), "lon": round(float(s["lon"]), 3)}
    try:
        trip = json.loads(fetch(ROUTER + quote(json.dumps({"locations": [a, b, a], "costing": "auto", "directions_type": "none"})), timeout=20))["trip"]
        parts = [trip["summary"]] + [leg["summary"] for leg in trip["legs"]]
        return float("inf") if any(x.get("has_toll") or x.get("has_ferry") for x in parts) else float(trip["summary"]["length"]) / 2
    except (TypeError, ValueError, KeyError) as e:
        raise RouterDown(str(e)) from e


def advise(stations, cc, lat, lon, fuel, road, now=None):
    """(drive?, station, price, saving in EUR) for one fuel seen from a point, or None when there are too few official prices or no clear answer.
    road(station) = one-way km by road (road_km); straight lines cross rivers, so every station the advice rests on is checked first."""
    now = now or datetime.now(timezone.utc)
    rows = []
    for s in stations:
        if re.search(r"medlemskap|members?\s*only|membership|mitgliedschaft|abonnement requis", s.get("brand") or s.get("name") or "", re.I):
            continue
        ps = [float(p["price"]) for p in s.get("prices") or [] if (p.get("price") or 0) > 0 and sp.fuel_match(p, fuel) and p.get("plausible") is not False
              and p.get("basis") != "regulated_max" and official(cc, s, p, now)]
        if ps and s.get("lat") and s.get("lon"):
            rows.append((min(ps), s))
    if not rows:
        return None
    floor = ADV_FLOOR.get(cc, 0.8) * statistics.median(p for p, _ in rows)      # far below the country's median = a typo or a special pump
    near = [(km(lat, lon, float(s["lat"]), float(s["lon"])), p, s) for p, s in rows if p >= floor]
    near = [(d * ADV_ROAD, p, s) for d, p, s in near if d <= ADV_KM]
    if len(near) < ADV_MIN_N:
        return None

    def cost(r):
        return (ADV_LITRES + 2 * r[0] * ADV_BURN) * r[1]
    checked = set()
    for i in range(ADV_ROUTES + 1):
        done = [r for r in near if id(r[2]) in checked and r[0] < float("inf")] if i >= ADV_NEAR else []
        first, best = min(done or near, key=lambda r: r[0]), min(near, key=cost)
        if first[0] == float("inf") or (i == ADV_ROUTES and not done):
            return None
        save = cost(first) - cost(best)
        drive = best is not first and save >= ADV_MIN_SAVE
        pick = best if drive else first
        todo = next((r for r in (first, pick) if id(r[2]) not in checked), None)
        if not todo:
            return drive, pick[2], pick[1], save
        if i < ADV_ROUTES:
            checked.add(id(todo[2]))
            near[next(k for k, r in enumerate(near) if r is todo)] = (road(todo[2]), todo[1], todo[2])
    best = min(done, key=cost)                               # limit reached: the best of the checked ones, if it clearly pays
    save = cost(first) - cost(best)
    return (True, best[2], best[1], save) if save >= ADV_MIN_SAVE else None


def advice_text(cc, town, stations, lang, fetch, now=None):
    """(text, link) with one recommendation per fuel for a town centre, or None."""
    A, R, cfg = ADVICE.get(lang) or ADVICE["en"], REPLY.get(lang) or REPLY["en"], sp.COUNTRIES[cc]
    lines, km_by = [], {}

    def road(s):
        if s["id"] not in km_by:
            km_by[s["id"]] = road_km(fetch, town["lat"], town["lon"], s)
        return km_by[s["id"]]
    for fuel, label in (("DIESEL", R["diesel"]), ("P95", R["p95"])):
        a = advise(stations, cc, town["lat"], town["lon"], fuel, road, now)
        if a:
            drive, s, price, save = a
            st = " ".join(", ".join(x for x in sp.station_label(s) if x).split())
            lines.append(A["go" if drive else "stay"].format(fuel=label, st=st, p=sp.money(price, cfg), s=f"{round(save)} €", l=ADV_LITRES))
    if not lines:
        return None
    link = f"{SITE}/?at={town['lat']:.3f},{town['lon']:.3f}&n={quote(town['name'])}"
    return "\n".join([A["lead"].format(town=town["name"]), *lines, A["src"].format(age=A["age"].get(cc, ""))]), link


def comment_lang(text):
    """Language code (a key of REPLY) for a comment: the language of the country word the person used; English otherwise."""
    words = {w.strip().lower() for w in re.split(r"[,/]", text or "") if w.strip()}
    for lang, native in NATIVE_WORDS.items():
        if words & set(native):
            return lang
    return "en"



def load_stations(c, fetch, cache=None):
    """Station list of a page-country (be-fr reads be.json). One download per file per run when a cache dict is passed."""
    f = sp.COUNTRIES[c].get("data", c)
    if cache is not None and f in cache:
        return cache[f]
    raw = fetch(f"{SITE}/{f}.json", timeout=120)
    out = json.loads(raw)["stations"] if raw else []
    if cache is not None:
        cache[f] = out
    return out


def km(lat1, lon1, lat2, lon2):
    return sp.haversine_km(lat1, lon1, lat2, lon2)


def find_town(stations, cc, name):
    """Town record (name, lat, lon, rows) for `name` in this country's station list, matched like the website's town pages."""
    cfg = sp.COUNTRIES[cc]
    slug = sp.slugify(sp.clean_city(name, cfg["lang"]), cfg["lang"])
    towns = [t for t in sp.towns_from_city(stations, cfg["lang"]) if len(t["rows"]) >= sp.MIN_STATIONS]
    sp.assign_slugs(towns, cfg["lang"], sp.TXT[cfg["lang"]]["near"])
    for t in sorted(towns, key=lambda t: -len(t["rows"])):
        if t["slug"] == slug or t["base"] == slug:
            return t
    return None


def cheapest_near(stations, cc, town, now=None, radius=RADIUS_KM, top=TOP_N):
    """{fuel_key: [(price, station), ...]} for P95 and DIESEL within `radius` km of the town centre, cheapest first."""
    cfg = sp.COUNTRIES[cc]
    now = now or datetime.now(timezone.utc)
    out = {}
    for fuel in ("P95", "DIESEL"):
        rows = []
        for s in stations:
            try:
                if km(town["lat"], town["lon"], float(s["lat"]), float(s["lon"])) > radius:
                    continue
            except (KeyError, TypeError, ValueError):
                continue
            fp = sp.fresh_price(s, fuel, now, cfg)
            if fp:
                rows.append((fp[0], s))
        out[fuel] = sorted(rows, key=lambda r: r[0])[:top]
    return out


def format_lines(cc, found, lang="en"):
    cfg = sp.COUNTRIES[cc]
    lines = []
    R = REPLY.get(lang) or REPLY["en"]
    for fuel, label in (("P95", R["p95"]), ("DIESEL", R["diesel"])):
        rows = found.get(fuel) or []
        if rows:
            items = "; ".join(f"{i}) {sp.station_label(s)[0]}, {sp.station_label(s)[1] or '-'} {sp.money(p, cfg)}{'*' if s.get('chain_price') else ''}" for i, (p, s) in enumerate(rows, 1))
            lines.append(f"{label}: {items}")
    return lines


def local_text(cc, town, found, lead, grade="C", lang="en"):
    R = REPLY.get(lang) or REPLY["en"]
    url = SITE + "/" if sp.COUNTRIES[cc].get("bot_only") else f"{SITE}/{cc}/{town['slug']}/"   # bot-only countries have no town page: the live map
    chain = any(s.get("chain_price") for rows in found.values() for _, s in rows)
    note = R["est"] if grade == "D" else R["ok"]
    if chain:
        note = R["chain"] + " " + note
    return f"{lead}\n" + "\n".join(format_lines(cc, found, lang)) + f"\n{note} {R['more']} {url}"


def usable(found):
    return len(found.get("P95") or []) >= 2 and len(found.get("DIESEL") or []) >= 2


def spotlight(fetch, used, today, audience=None, days=30):
    """(text, key) for a rotating town (or a town where our followers are, in aggregate), None if nothing usable."""
    grades = {}
    try:
        meta = json.loads(fetch(SITE + "/meta.json"))
        grades = {c["country"].lower(): c.get("grade") for c in meta.get("countries", [])}
    except Exception:
        return None
    recent = {r.get("key") for r in used if str(r.get("format", "")).startswith("spotlight") and (today - datetime.fromisoformat(r["date"]).date()).days < days}
    candidates = []
    for place in (audience or {}):                       # "City, Region, Country" -> aggregate follower cities, biggest first
        parts = [p.strip() for p in place.split(",")]
        cc = COUNTRY_WORDS.get(parts[-1].lower(), "").lower()
        if cc in SUPPORTED and parts[0]:
            candidates.append((cc, parts[0]))
    candidates += [c for c in CITIES if c not in candidates]
    cache = {}
    for cc, name in candidates:
        key = f"{cc}-{sp.slugify(name, sp.COUNTRIES[cc]['lang'])}"
        if key in recent or grades.get(cc) not in ("A", "B", "C", "D"):
            continue
        stations = load_stations(cc, fetch, cache)
        town = find_town(stations, cc, name)
        if not town:
            continue
        found = cheapest_near(stations, cc, town)
        if usable(found):
            return local_text(cc, town, found, f"Cheapest fuel within {RADIUS_KM} km of {town['name']} today:", grades.get(cc)), key
    return None


def advice_post(fetch, used, today, days=30):
    """(text, key, link, language) for the next big town with official prices, in the language of that town; None if nothing usable."""
    recent = {r.get("key") for r in used if str(r.get("format", "")).startswith("spotlight") and (today - datetime.fromisoformat(r["date"]).date()).days < days}
    cache, by = {}, {c: [n for cc, n in CITIES if cc == c] for c in ADVICE_CC}
    order = [(c, by[c][i]) for i in range(max(map(len, by.values()))) for c in ADVICE_CC if i < len(by[c])]      # one town per country in turn
    for cc, name in order:
        lang = sp.COUNTRIES[cc]["lang"]
        key = f"{cc}-{sp.slugify(name, lang)}"
        if key in recent:
            continue
        stations = load_stations(cc, fetch, cache)
        town = find_town(stations, cc, name)
        try:
            a = advice_text(cc, town, stations, lang, fetch) if town else None
        except RouterDown:
            return None                                      # the caller posts something else today
        if a:
            return a[0], key, a[1], lang
    return None


def match_comment(text, supported=SUPPORTED):
    """Split a comment like 'Hamburg, Germany' into (name, cc or None). Returns None for text that is clearly not a town."""
    t = re.sub(r"[^\w\s,/.\-]", " ", text or "").strip()
    if not t or len(t) > 60 or len(t.split()) > 6:
        return None
    parts = [p.strip() for p in re.split(r"[,/]", t) if p.strip()]
    cc = None
    if len(parts) >= 2 and parts[-1].lower() in COUNTRY_WORDS:
        cc = COUNTRY_WORDS[parts[-1].lower()].lower()
        parts = parts[:-1]
    name = parts[0] if parts else ""
    if cc and cc not in supported:
        return None
    return (name, cc) if name else None


def answer_for(name, cc, fetch, now=None, grades=None, cache=None, lang="en"):
    """Reply text for a comment, or None if the town cannot be found uniquely in a supported country."""
    options = [cc] if cc else SUPPORTED
    hits = []
    for c in options:
        for v in ([c, "be-fr"] if c == "be" else [c]):         # Belgium: Dutch names first, then French names on the same data
            stations = load_stations(v, fetch, cache)
            town = find_town(stations, v, name) if stations else None
            if town:
                hits.append((v, town, stations))
                break
    if len(hits) != 1:
        return NO_TOWN.get(lang, NO_TOWN["en"]) if cc and load_stations(cc, fetch, cache) else None      # no reply to a word that may not be a town, or when the data did not load
    c, town, stations = hits[0]
    if c in ADVICE_CC:
        try:
            a = advice_text(c, town, stations, lang, fetch, now)
        except RouterDown:
            a = None
        if a:
            A, R = ADVICE.get(lang) or ADVICE["en"], REPLY.get(lang) or REPLY["en"]
            return f"{a[0]}\n{A['here']} {a[1]}\n{R['another']}"
    found = cheapest_near(stations, c, town, now)
    if not usable(found):
        return None
    if grades is None:
        try:
            grades = {x["country"].lower(): x.get("grade") for x in json.loads(fetch(SITE + "/meta.json")).get("countries", [])}
        except Exception:
            grades = {}
    g = sp.COUNTRIES[c].get("data", c)
    if grades and grades.get(g) not in ("A", "B", "C", "D"):
        return None                                          # no usable source grade: say nothing rather than guess
    R = REPLY.get(lang) or REPLY["en"]
    return local_text(c, town, found, R["lead"].format(km=RADIUS_KM, town=town["name"]), (grades or {}).get(g, "C"), lang) + chr(10) + R["another"]
