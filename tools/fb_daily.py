"""Builds today's Facebook post for the Euro Fuel Prices Page: text, link and a share-card image.

Deterministic on purpose: the daily automation only *posts* what this prints, so the wording and numbers can be reviewed
and tested. Prints one JSON object: {"skip": "<reason>"} or {"text", "image", "format", "key"}.

    python tools/fb_daily.py [--date YYYY-MM-DD] [--out DIR]

Rules baked in: one post a day (the log in docs/facebook/post_log.csv is checked), data older than 36 h -> skip,
no engagement bait ("like/share"), figures are always "median station price", the data grade is mentioned when it is not A/B,
a pair/country is not repeated within 14 days. Weekday plan: Mon Nordic ranking (odd weeks) or advice for one town (even weeks), Tue border pair, Wed price quiz, Thu feature tip,
Fri local spotlight (cheapest within 10 km of a town), Sat "comment your town", Sun feature tip.
A price drop in Belgium (be_drop, Dutch + French) takes the place of that day's post: at most once a week, never instead of an advice post.
"""
import csv
import json
import os
import subprocess
import sys
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))
from europe_index import BORDER_PAIRS, NAMES, pair_slug  # noqa: E402

SITE = "https://eurofuelprices.com"
LOG = ROOT / "docs" / "facebook" / "post_log.csv"
CF_IP = "104.21.74.127"   # fallback only: this machine's DNS has failed for the domain before
MIN_N = 300               # a country needs this many priced stations to be quoted: the same as src/europe_index.MIN_N, so the post text and the picture (og/europe.png) always name the same countries
FILL_L = 50
HIST = ROOT / "docs" / "facebook" / "medians.csv"   # one row per day, country and fuel: the median we quoted; the news post compares it with a week ago
NEWS_MIN_PCT = 1.5                                  # a weekly move below this is not news
NEWS_FUELS = (("p95", "Petrol 95"), ("diesel", "Diesel"))

# Interaction first (2026-11-15): Facebook reaches posts with external links much less (Meta tests 2 link posts a month for Pages), so a post carries its link
# only for the formats below and only LINKS_PER_MONTH times a month (logged as format "<format>-link"). Every other post ends with the invitation to
# comment a town, which the reply bot answers, and points to the Page's website button instead of printing a link.
LINK_FORMATS = ("ranking", "spotlight", "border-pair")
LINKS_PER_MONTH = 2
# Variety (2026-11-16): the town invitation and the closing question rotate by day so two posts in a row never end the same way. Examples use countries the reply bot answers.
TOWN_ASKS = [
    "Comment your town and country (e.g. “Hamburg, Germany”) and we reply with the cheapest petrol and diesel within 10 km.",
    "Where do you usually fill up? Comment “Town, Country” (e.g. “Malmö, Sweden”) and we reply with the cheapest pumps within 10 km.",
    "Curious about the cheapest pump near you? Comment your town and country, e.g. “Lyon, France”, and we reply with the cheapest petrol and diesel nearby.",
    "Drop your town and country below (e.g. “Aarhus, Denmark”) and we reply with the cheapest pumps within 10 km.",
    "Commuting or travelling? Comment a town and country (e.g. “Munich, Germany”) and we reply with the cheapest petrol and diesel there.",
    "Planning a trip? Comment where you are heading (e.g. “Zurich, Switzerland”) and we reply with the cheapest pumps within 10 km.",
    "Want a local price check? Comment “Town, Country” (e.g. “Rotterdam, Netherlands”) and we reply with the cheapest petrol and diesel nearby.",
]
RANKING_ASKS = ["Does your country’s price surprise you?", "Is your country at the cheap end or the dear end?", "Which of these would you fill up in?",
                "What do you pay per litre at home?", "Where do you think your country ranks?"]
BORDER_ASKS = ["Would you drive across the border for that?", "Is that saving worth the detour for you?", "Have you ever filled up across the border?",
               "How far would you drive to save that much?"]


def planned_day(now=None):
    """The day a scheduled Reel or weekly video was meant for: GitHub starts 16:20 UTC crons up to 16 hours late, so until noon it is still yesterday's.
    Runs started by hand mean today."""
    now = now or datetime.now(timezone.utc)
    return (now - timedelta(hours=12) if os.environ.get("GITHUB_EVENT_NAME") == "schedule" else now).date()


def rotate(pool, today, salt=0):
    return pool[(today.toordinal() + salt) % len(pool)]


CTA_TOWN = TOWN_ASKS[0]   # kept for callers that need one fixed text
CTA_NOLINK = "The live map is behind the website button on our Page."
# Swedish track (2026-12-01): Sat local-ask every week, Mon Nordic ranking on odd ISO weeks, Wed quiz on even weeks (SE-DK / NO-SE alternating).
SV_TOWN_ASKS = [
    "Var tankar du? Skriv “Ort, Sverige” (t.ex. “Malmö, Sverige”) så svarar vi med de billigaste mackarna inom 10 km.",
    "Pendlar du eller ska ut på resa? Skriv en ort och land, t.ex. “Helsingborg, Sverige”, så svarar vi med billigaste bensin och diesel där.",
    "Nyfiken på billigaste macken nära dig? Skriv din ort och land så svarar vi med bensin- och dieselpriser inom 10 km.",
]
SV_RANKING_ASKS = ["Var tankar du?", "Är din mack billigare eller dyrare än så här?", "Skulle du köra över gränsen för det?"]
SV_CTA_NOLINK = "Live-kartan finns bakom webbplatsknappen på vår sida."
SV_NAMES = {"SE": "Sverige", "DK": "Danmark", "NO": "Norge", "DE": "Tyskland", "FI": "Finland"}
SV_NOTE = "; svenska priser är uppskattningar från community-rapporter"
DE_TOWN_ASKS = [
    "Wo tankst du? Schreib “Stadt, Land” (z. B. “München, Deutschland”), dann antworten wir mit den günstigsten Tankstellen im Umkreis von 10 km.",
    "Pendelst du oder bist du auf Reisen? Schreib Ort und Land, z. B. “Salzburg, Österreich”, dann nennen wir dir den günstigsten Sprit dort.",
    "Neugierig auf die günstigste Tankstelle in deiner Nähe? Schreib Ort und Land, wir antworten mit Benzin- und Dieselpreisen im Umkreis von 10 km.",
]
DE_RANKING_ASKS = ["Wo tankst du?", "Ist deine Tankstelle günstiger oder teurer als das hier?", "Würdest du dafür über die Grenze fahren?"]
DE_CTA_NOLINK = "Die Live-Karte findest du über den Website-Button auf unserer Seite."
DE_NAMES = {"DE": "Deutschland", "AT": "Österreich", "CH": "der Schweiz", "PL": "Polen", "NL": "den Niederlanden", "CZ": "Tschechien"}
DE_NOTE = "; Medianpreise von heute, an einzelnen Tankstellen kann es abweichen"
DE_LOCAL_ASK = ("Wo tankst du? Schreib deinen Ort (und das Land, z. B. “Hamburg, Deutschland”), dann antworten wir mit den günstigsten Benzin- und "
                "Dieseltankstellen im Umkreis von 10 km, laut unserer Karte. Kostenlos, ohne Konto, ohne Werbung. Wir decken Deutschland, Österreich, die Schweiz und fast ganz Europa ab.")
FR_TOWN_ASKS = ["Où faites-vous le plein ? Écrivez « ville, pays » (p. ex. « Lyon, France ») et nous vous répondons avec un conseil.",
                "Vous prenez la route ? Écrivez la ville et le pays, nous vous dirons où faire le plein."]
FR_CTA_NOLINK = "La carte en direct se trouve derrière le bouton du site web sur notre Page."
IT_TOWN_ASKS = ["Dove fai il pieno? Scrivi “città, paese” (es. “Bologna, Italia”) e ti rispondiamo con un consiglio.",
                "Ti metti in viaggio? Scrivi città e paese e ti diciamo dove conviene fare il pieno."]
IT_CTA_NOLINK = "La mappa in tempo reale è dietro il pulsante del sito sulla nostra Pagina."
PT_TOWN_ASKS = ["Onde abastece? Escreva “cidade, país” (ex.: “Braga, Portugal”) e respondemos com um conselho.",
                "Vai viajar? Escreva a cidade e o país e dizemos onde compensa abastecer."]
PT_CTA_NOLINK = "O mapa em direto está no botão do site na nossa Página."
TEXTS = {"it": (IT_TOWN_ASKS, IT_CTA_NOLINK), "pt": (PT_TOWN_ASKS, PT_CTA_NOLINK), "sv": (SV_TOWN_ASKS, SV_CTA_NOLINK), "de": (DE_TOWN_ASKS, DE_CTA_NOLINK), "fr": (FR_TOWN_ASKS, FR_CTA_NOLINK)}
SV_LOCAL_ASK = ("Var tankar du? Skriv din ort (och land, t.ex. “Malmö, Sverige”) så svarar vi med de billigaste bensin- och dieselmackarna "
                "inom 10 km, enligt vår karta. Gratis, utan konto, utan reklam. Vi täcker Sverige, Norge, Danmark, Finland och större delen av Europa.")


QUIZ_PAIRS = [("SE", "DK"), ("NO", "SE"), ("DE", "AT"), ("DE", "PL"), ("DE", "CZ")]


def link_budget_left(used, today):
    month = today.isoformat()[:7]
    return sum(1 for r in used if str(r.get("date", ""))[:7] == month and str(r.get("format", "")).endswith("-link")) < LINKS_PER_MONTH


def compose(body, url, label, fmt, used, today, allow_link=True, lang=None):
    """-> (text, logged format). The link goes in only for LINK_FORMATS while the month's allowance lasts; the town invitation goes on every post except the ask itself."""
    link = allow_link and fmt in LINK_FORMATS and link_budget_left(used, today)
    parts = [body]
    if fmt != "local-ask":
        parts.append(rotate(TEXTS[lang][0] if lang else TOWN_ASKS, today))
    parts.append(f"{label}{url}" if link else (TEXTS[lang][1] if lang else CTA_NOLINK))
    return "\n\n".join(parts), (fmt + "-link" if link else fmt)

FEATURES = [
    ("noon-rule", "Tip for Germany and Austria: fill up before 12:00", "Fuel prices there can only rise once a day, at 12:00 (price cuts are allowed any time). Open a station and the app shows how long is left before the next possible rise. Do you usually fill up before or after noon?", "/"),
    ("cheapest-in-view", "Tip: find the cheapest pump on your screen", "Pan or zoom the map and the “Cheapest in view” card shows the lowest price among the stations you can see. Which fuel do you fill most: petrol 95 or diesel?", "/"),
    ("tank-size", "Tip: see what a full tank really costs", "Set your tank size once and every station shows the cost of a fill-up, not just the price per litre. What size is your tank?", "/"),
    ("favourites", "Tip: save your usual stations", "Tap the star on a station to keep it in your Saved list, so your regular pumps are one tap away. How many stations do you usually choose between?", "/"),
    ("border-run", "Tip: is the border run worth it?", "The “Border run” calculator compares filling up here with driving to another country and includes the extra kilometres, so you see the real saving. Which border do you cross?", "/"),
    ("road-trip", "Tip: plan fuel for a road trip", "“Road trip: where to fill up?” takes your distance and the countries on the way and shows where the fuel is cheapest. Where is your next trip?", "/"),
    ("route-planner", "Tip: cheapest pumps along your route", "Open the Route tab, enter a start and a destination, and the app lists priced pumps along the way with the detour for each. Where would you plan a route first?", "/"),
    ("my-car", "Tip: set up your car", "Enter your car’s consumption and tank once and the app works out costs for your car (plug-in hybrids are supported). What do you drive?", "/"),
    ("share-station", "Tip: share a price with one tap", "Use Share on a station to send a picture of its price and a link, handy for a friend or the family group chat. Who would you send it to?", "/"),
    ("navigate", "Tip: one tap to navigate", "Go opens your favourite navigation app: Google Maps, Waze, Apple Maps or HERE. Which one do you use?", "/"),
    ("home-screen", "Tip: add it to your home screen", "Add EuroFuelPrices to your home screen and it opens like an app, with the last prices saved if the signal drops. Have you tried it yet?", "/"),
    ("source-age", "Tip: every price shows its source and age", "We label where a price comes from and how old it is, and dim stale ones, so you can tell a fresh price from an old guess. Would you like to see anything else on the label?", "/about.html"),
    ("widget", "For website owners: a free fuel price widget", "One line of HTML puts today’s median petrol or diesel price for a country on your site, free and without sign-up. Which country would you show?", "/embed.html"),
    ("open-data", "Open data: country medians for download", "We publish the country medians as JSON and CSV, free to reuse with a link. What would you build with them?", "/europe/"),
    ("languages", "Tip: dark mode and your language", "The app follows your device’s light or dark theme and speaks Swedish, German, French, Spanish and English. Which language should we add next?", "/"),
]


def fetch(url: str, dest: Path = None, timeout: int = 30):
    """Download with curl: direct first, then through the known Cloudflare address if DNS fails."""
    if url.startswith("https://valhalla1."):                    # public router: at most one request a second, and say who we are
        time.sleep(1)
        r = subprocess.run(["curl", "-sS", "-f", "-m", str(timeout), "-A", "eurofuelprices.com", url], capture_output=True)
        return r.stdout.decode("utf-8") if r.returncode == 0 else None
    for extra in ([], ["--resolve", f"eurofuelprices.com:443:{CF_IP}"]):
        cmd = ["curl", "-sS", "-f", "-m", str(timeout)] + extra + (["-o", str(dest)] if dest else []) + [url]
        r = subprocess.run(cmd, capture_output=True)
        if r.returncode == 0:
            return dest if dest else r.stdout.decode("utf-8")
    return None


def read_log():
    if not LOG.exists():
        return []
    with LOG.open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def pick(options, used, today, days=14):
    recent = {r["key"] for r in used if r.get("key") and (today - date.fromisoformat(r["date"])).days < days}
    for o in options:
        if o not in recent:
            return o
    return options[0]


def medians(doc):
    out = {}
    for r in doc["rows"]:
        if r["stations"] >= MIN_N:   # grade D (community estimates) is quoted too, but always marked as an estimate
            out[(r["country"], r["fuel"])] = (r["median_eur_per_litre"], r["stations"], r["source_grade"])
    return out


def record_history(m, today, path):
    """Append today's medians once (idempotent per date). path None = do nothing (local runs and tests)."""
    if path is None:
        return
    path = Path(path)
    rows = list(csv.reader(path.open(encoding="utf-8"))) if path.exists() else []
    if any(r and r[0] == today.isoformat() for r in rows):
        return
    new = [[today.isoformat(), c, f, f"{v[0]:.4f}"] for (c, f), v in sorted(m.items())]
    with path.open("a", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        if not rows:
            w.writerow(["date", "country", "fuel", "median_eur_per_litre"])
        w.writerows(new)


def week_news(m, today, path):
    """The biggest week-on-week move among the countries we quote, as (text body, key) or None.
    Compares with the stored median from 6 to 8 days ago (nearest to 7); needs both values and a move of at least NEWS_MIN_PCT."""
    path = Path(path) if path else None
    if path is None or not path.exists():
        return None
    old = {}
    for r in csv.DictReader(path.open(encoding="utf-8")):
        try:
            gap = (today - date.fromisoformat(r["date"])).days
            v = float(r["median_eur_per_litre"])
        except (ValueError, KeyError):
            continue
        if 6 <= gap <= 8 and v > 0:
            k = (r["country"], r["fuel"])
            if k not in old or abs(gap - 7) < abs(old[k][1] - 7):
                old[k] = (v, gap)
    best = None
    for (cc, fuel), (new, _n, grade) in m.items():
        if (cc, fuel) not in old or fuel not in dict(NEWS_FUELS) or cc not in NAMES:
            continue
        before = old[(cc, fuel)][0]
        pct = (new - before) / before * 100
        if abs(pct) >= NEWS_MIN_PCT and (best is None or abs(pct) > abs(best[0])):
            best = (pct, cc, fuel, before, new, grade)
    if not best:
        return None
    pct, cc, fuel, before, new, grade = best
    cents = round((new - before) * 100)
    word = "up" if pct > 0 else "down"
    text = (f"{dict(NEWS_FUELS)[fuel]} in {NAMES[cc]}: {word} {abs(cents)} cents per litre in a week "
            f"(€{before:.2f} to €{new:.2f}, median station prices{grade_note([grade])}).")
    return text, f"{cc}-{fuel}-{today.isoformat()}"


DROP_MIN, DROP_EVERY = 0.03, 7      # EUR per litre against a week ago; at most one price-drop post in this many days
BE_TEXT = (("In België is tanken goedkoper geworden", "Euro 95", "Diesel", "{f}: {p} € per liter, {c} cent minder dan een week geleden", "Mediaanprijs van {n} tankstations, bron ANWB, indicatief.",
            "Waar tank je? Reageer met je gemeente, bijvoorbeeld “Gent, België”, en we antwoorden met de goedkoopste tankstations binnen 10 km."),
           ("Faire le plein en Belgique coûte moins cher", "Sans plomb 95", "Diesel", "{f} : {p} € le litre, {c} centimes de moins qu’il y a une semaine", "Prix médian de {n} stations, source ANWB, à titre indicatif.",
            "Où faites-vous le plein ? Commentez votre commune, par exemple « Liège, Belgique », et nous répondons avec les stations les moins chères dans un rayon de 10 km."))


def be_drop(m, today, used, path):
    """Dutch + French post text when fuel in Belgium is at least DROP_MIN cheaper than a week ago, else None.
    The previous reading (at most 3 days old) must show the drop too: single days jump by 5 cents and back."""
    if any(r.get("format") == "price-drop" and (today - date.fromisoformat(r["date"])).days < DROP_EVERY for r in used) or not path or not Path(path).exists():
        return None
    hist = {}
    for r in csv.DictReader(Path(path).open(encoding="utf-8")):
        try:
            if r["country"] == "BE":
                hist.setdefault(r["fuel"], {})[(today - date.fromisoformat(r["date"])).days] = float(r["median_eur_per_litre"])
        except (ValueError, KeyError):
            continue
    hits = []
    for i, fuel in ((1, "p95"), (2, "diesel")):
        h, now = hist.get(fuel, {}), m.get(("BE", fuel))
        week, prev = next((h[d] for d in (7, 8, 6) if d in h), None), next((h[d] for d in (1, 2, 3) if d in h), None)
        if now and week and prev and round(week - max(now[0], prev), 4) >= DROP_MIN:
            hits.append((i, now[0], round((week - now[0]) * 100), now[1]))
    if not hits:
        return None
    return "\n\n".join("\n".join([T[0] + ".", *(T[3].format(f=T[i], p=f"{p:.2f}".replace(".", ","), c=c) + "." for i, p, c, _ in hits),
                                   T[4].format(n=f"{min(h[3] for h in hits)}"), T[5]]) for T in BE_TEXT)


def grade_note(grades):
    g = set(grades)
    if "D" in g:
        return "; estimates from community reports"
    return "; unofficial source, so indicative" if g - {"A", "B"} else ""


def pair_data(m, a, b):
    rows = []
    for fuel, label in (("p95", "Petrol 95"), ("diesel", "Diesel")):
        if (a, fuel) in m and (b, fuel) in m:
            rows.append((label, m[(a, fuel)], m[(b, fuel)]))
    return rows


def pair_post(m, a, b, quiz=False, today=None):
    rows = pair_data(m, a, b)
    if not rows:
        return None
    label, va, vb = max(rows, key=lambda r: abs(r[2][0] - r[1][0]))
    d = vb[0] - va[0]
    cheaper = NAMES[a] if d > 0 else NAMES[b]
    dearer = NAMES[b] if d > 0 else NAMES[a]
    url = f"{SITE}/europe/{pair_slug(a, b)}/"
    note = grade_note([va[2], vb[2]])
    if quiz:
        text = f"Quick quiz: {label.lower()} in {NAMES[a]} or in {NAMES[b]}, where is it cheaper today? Answer in the comments."
    else:
        text = (f"{label} is about €{abs(d):.2f} per litre cheaper in {cheaper} than in {dearer} today (median station price{note}), "
                f"about €{abs(d) * FILL_L:.2f} on a {FILL_L} L fill-up. {rotate(BORDER_ASKS, today or date.today())}")
    return text, f"{SITE}/og/{pair_slug(a, b)}.png", url


# Cadence (2026-11-16): 7 pieces a week instead of 11 - posts Mon, Wed, Fri, Sat; Reels Tue and Thu; the weekly video on Sunday.
POST_DAYS = (0, 2, 4, 5)
FORCE_WD = {"ranking": 0, "border-pair": 1, "quiz": 2, "feature": 3, "spotlight": 4, "local-ask": 5, "de-ranking": 0, "de-local-ask": 5, "price-drop": 2}   # a forced format uses that weekday's recipe


def build(today: date, out: Path, audience=None, download=True, force=None, nolink=False):
    """force = one of FORCE_WD (a one-off post of that format, also on a day that already has a post); nolink = never print the link."""
    used = read_log()
    if not force and any(r["date"] == today.isoformat() and r.get("format") != "skip" for r in used):
        return {"skip": "already posted today"}
    raw = fetch(SITE + "/open-data/national-averages.json")
    if not raw:
        return {"skip": "site unreachable"}
    doc = json.loads(raw)
    upd = datetime.fromisoformat(doc["updated"].replace("Z", "+00:00").replace(" ", "T")) if "T" in doc["updated"] or " " in doc["updated"] else None
    if upd is not None and upd.tzinfo is None:
        upd = upd.replace(tzinfo=timezone.utc)
    if upd is None or datetime.now(timezone.utc) - upd > timedelta(hours=36):
        return {"skip": "data older than 36 h"}
    m = medians(doc)
    record_history(m, today, HIST if os.environ.get("GITHUB_ACTIONS") == "true" else None)   # only the scheduled CI run keeps history
    wd = FORCE_WD[force] if force else today.weekday()   # Mon=0
    if not force and wd not in POST_DAYS:
        return {"skip": "no post planned today (Reel or weekly-video day)"}
    if not force and wd == 2 and today.isocalendar()[1] % 2:   # Wednesdays alternate quiz / feature tip
        wd = 3
    adv = None
    if wd == 4 or (wd == 0 and not force and today.isocalendar()[1] % 2 == 0):   # even-week Mondays too: advice instead of a ranking (odd weeks stay Swedish: no official prices there)
        import fb_local
        adv = fb_local.advice_post(fetch, used, today)          # one recommendation where official prices exist (fb_local.ADVICE_CC)
        wd = 4 if adv else wd
    drop = be_drop(m, today, used, HIST) if force == "price-drop" or (not force and not adv) else None      # never in place of an advice post
    if force == "price-drop" and not drop:
        return {"skip": "no price drop in Belgium"}
    pairs = [p for p in BORDER_PAIRS if pair_data(m, *p)]
    result = None
    force_de = bool(force and force.startswith("de-"))   # one-off German post, whatever the ISO week
    lang = None
    nordic = [c for c in ("SE", "DK", "NO") if (c, "p95") in m]
    if drop:
        result = (drop, f"{SITE}/og-image.png", "price-drop", f"be-{today.isoformat()}", SITE, "")
    elif wd == 0 and not force_de and today.isocalendar()[1] % 2 and len(nordic) == 3:   # Swedish Nordic ranking on odd ISO weeks
        v = {c: m[(c, "p95")][0] for c in nordic}
        result = (f"Bensin 95 i Norden idag: Sverige {v['SE']:.2f} €/l, Danmark {v['DK']:.2f} €, Norge {v['NO']:.2f} € "
                  f"(medianpris per mack{SV_NOTE if m[('SE', 'p95')][2] == 'D' else ''}). {rotate(SV_RANKING_ASKS, today)}",
                  f"{SITE}/og/europe.png", "ranking", "sv-nordic", f"{SITE}/europe/", "Hela rankingen: ")
        lang = "sv"
    elif wd == 0 and all((c, "p95") in m for c in ("DE", "AT", "CH")):   # German DACH ranking on even ISO weeks
        v = {c: m[(c, "p95")][0] for c in ("DE", "AT", "CH")}
        result = (f"Benzin 95 in der DACH-Region heute: Deutschland {v['DE']:.2f} €/l, Österreich {v['AT']:.2f} €, Schweiz {v['CH']:.2f} € "
                  f"(Medianpreis je Tankstelle{DE_NOTE}). {rotate(DE_RANKING_ASKS, today)}",
                  f"{SITE}/og/europe.png", "ranking", "de-dach", f"{SITE}/europe/", "Das ganze Ranking: ")
        lang = "de"
    elif wd == 0:   # ranking
        p95 = sorted((v[0], c) for (c, f), v in m.items() if f == "p95")
        if len(p95) >= 8:
            lo, hi = p95[0], p95[-1]
            note = grade_note([m[(lo[1], "p95")][2], m[(hi[1], "p95")][2]])
            text = (f"Petrol 95 across Europe today: cheapest {NAMES[lo[1]]} at €{lo[0]:.2f}/L, most expensive {NAMES[hi[1]]} at €{hi[0]:.2f}/L "
                    f"(median station prices{note}). {rotate(RANKING_ASKS, today)}")
            result = (text, f"{SITE}/og/europe.png", "ranking", "europe", f"{SITE}/europe/", "Full ranking: ")
    elif wd == 4:   # local spotlight: cheapest within 10 km of a town (aggregate: rotating town or where followers are)
        built = None if adv else fb_local.spotlight(fetch, used, today, audience)
        if adv:
            lang = adv[3]
            result = (adv[0], f"{SITE}/og-image.png", "spotlight", adv[1], adv[2], fb_local.ADVICE[lang]["here"] + " ")
        elif built:
            body, _, url = built[0].rpartition(" More: ")          # fb_local.local_text ends with "More: <town page>"
            result = (body or built[0], f"{SITE}/og-image.png", "spotlight", built[1], url if body else SITE, "More: ")
    elif wd == 5:   # opt-in: people comment their town, the bot replies with the cheapest nearby (Swedish odd weeks, German even weeks)
        lang = "de" if force_de or today.isocalendar()[1] % 2 == 0 else "sv"
        result = (DE_LOCAL_ASK if lang == "de" else SV_LOCAL_ASK, f"{SITE}/og-image.png", "local-ask", f"{lang}-local-ask", SITE, "")
    elif wd == 2 and any(pair_data(m, *q) for q in QUIZ_PAIRS):   # Swedish / German quiz, pairs alternate every second week
        opts = [q for q in QUIZ_PAIRS if pair_data(m, *q)]
        a, b = opts[(today.isocalendar()[1] // 2) % len(opts)]
        label = max(pair_data(m, a, b), key=lambda r: abs(r[2][0] - r[1][0]))[0]
        lang = "de" if "DE" in (a, b) and "SE" not in (a, b) else "sv"
        if lang == "de":
            fuel = "Benzin 95" if label == "Petrol 95" else "Diesel"
            text = f"Kurze Quizfrage: {fuel} in {DE_NAMES[a]} oder {DE_NAMES[b]}, wo ist es heute günstiger? Antwort gern in die Kommentare, die Auflösung folgt."
        else:
            fuel = "Bensin 95" if label == "Petrol 95" else "Diesel"
            text = f"Snabbfråga: {fuel.lower()} i {SV_NAMES[a]} eller {SV_NAMES[b]}, var är det billigast idag? Svara i kommentarerna, facit kommer."
        result = (text, f"{SITE}/og/{pair_slug(a, b)}.png", "quiz", f"{lang}-{a}-{b}-quiz", f"{SITE}/europe/{pair_slug(a, b)}/",
                  "Die Zahlen: " if lang == "de" else "Siffrorna: ")
    elif wd in (1, 2):   # border pair / quiz
        ranked = sorted(pairs, key=lambda p: -max(abs(r[2][0] - r[1][0]) for r in pair_data(m, *p)))
        keys = [pair_slug(*p) for p in ranked]
        key = pick(keys, used, today)
        a, b = next(p for p in ranked if pair_slug(*p) == key)
        built = pair_post(m, a, b, quiz=(wd == 2), today=today)
        if built:
            result = (built[0], built[1], {1: "border-pair", 2: "quiz"}[wd], key, built[2], "Numbers: ")
    elif wd in (3, 6):   # feature tips (how to use); a real weekly move beats a tip
        news = week_news(m, today, HIST)
        if news and not any(r.get("key") == news[1] for r in used):
            result = (f"{news[0]} {rotate(RANKING_ASKS, today)}", f"{SITE}/og/europe.png", "news", news[1], f"{SITE}/europe/", "Full ranking: ")
    if result is None and wd in (3, 6):
        key = pick([f[0] for f in FEATURES], used, today, days=len(FEATURES) - 1)
        f = next(x for x in FEATURES if x[0] == key)
        result = (f"{f[1]}. {f[2]}", f"{SITE}/og-image.png", "feature", key, SITE + f[3], "")
    if not result:
        return {"skip": "not enough data for today's format"}
    body, img_url, fmt, key, url, label = result
    text, logged = (body, fmt) if drop else compose(body, url, label, fmt, used, today, allow_link=not nolink, lang=lang)      # the drop post has its own invitation in both languages
    res = {"text": text, "image_url": img_url, "format": logged, "key": key, "date": today.isoformat()}
    if download:                      # the browser route needs a local file; the Graph API route posts the public URL
        out.mkdir(parents=True, exist_ok=True)
        img = out / f"fb_{today.isoformat()}.png"
        if not fetch(img_url, img):
            return {"skip": f"image not available: {img_url}"}
        res["image"] = str(img)
    return res


def main():
    today = date.today()
    out = ROOT / "docs" / "facebook" / "daily"
    a = sys.argv
    if "--date" in a:
        today = date.fromisoformat(a[a.index("--date") + 1])
    if "--out" in a:
        out = Path(a[a.index("--out") + 1])
    print(json.dumps(build(today, out), ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
