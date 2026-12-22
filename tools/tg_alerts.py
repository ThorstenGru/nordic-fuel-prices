"""Belgian price-alert job (runs in GitHub Actions, .github/workflows/tg-alerts.yml).

Reads the subscriptions from the Worker (GET /api/tg/subs), the published be.json, and sends a Telegram message when the cheapest pump within a
subscriber's radius got at least DROP cheaper than at the last check (plus one first snapshot per new subscription). Results go back to the Worker
(POST /api/tg/done). Design and wording rules: docs/ALERTS_BE_PLAN_2026-12-21.md.

Honesty: BE prices come from ANWB (grade C) without a timestamp per price, so every message says "indicative"; nothing is sent when the scrape is not fresh
or too thin, and prices flagged plausible:false are never used. Env: TG_BOT_TOKEN, TG_JOB_SECRET (both missing = do nothing, exit 0). --dry-run prints instead of sending.
"""
import json
import math
import os
import subprocess
import statistics
import sys
import urllib.error
import urllib.request
from datetime import date, datetime, timezone

sys.path.insert(0, os.path.dirname(__file__))
from fb_daily import fetch  # noqa: E402  (curl with the Cloudflare DNS fallback; urllib gets 403 from our own site)

SITE = "https://eurofuelprices.com"
MIN_N = 300              # priced stations needed, the same threshold as the Facebook posts
MAX_AGE_H = 3            # newest scrape must be younger than this
DROP = 0.03              # EUR per litre
MIN_REL = 0.85           # a price below this share of the national median is treated as unverified (ANWB/BE has diesel at 1.54 next to a median of 2.02) and never alerted on
WARN_DAYS, EXPIRE_DAYS = 80, 90

FUEL = {"diesel": lambda p: p["fuel_type"] == "DIESEL", "p95": lambda p: p["fuel_type"] in ("95", "E10")}
NAME = {"nl": {"diesel": "diesel", "p95": "benzine 95"}, "fr": {"diesel": "diesel", "p95": "essence 95"}, "en": {"diesel": "diesel", "p95": "petrol 95"}}
MSG = {
    "nl": {
        "first": "Nu: goedkoopste {fuel} binnen {r} km: EUR {p} bij {name}, {city} (ca. {km} km). Indicatief, bron ANWB zonder tijdstempel per prijs. Ik meld je bij een daling van 3 cent of meer. /stop wist alles.",
        "drop": "Daling: goedkoopste {fuel} binnen {r} km is nu EUR {p} ({cents} cent lager dan eerder, EUR {old}) bij {name}, {city} (ca. {km} km). Indicatief, bron ANWB.",
        "warn": "Je prijsalert loopt over 10 dagen af. Stuur /renew om te verlengen, anders wis ik je gegevens.",
        "bye": "Je prijsalert is verlopen en je gegevens zijn gewist. Stuur je locatie opnieuw om opnieuw te beginnen.",
    },
    "fr": {
        "first": "Maintenant : {fuel} le moins cher dans {r} km : EUR {p} chez {name}, {city} (env. {km} km). Indicatif, source ANWB sans horodatage par prix. Je vous préviens en cas de baisse de 3 centimes ou plus. /stop efface tout.",
        "drop": "Baisse : le {fuel} le moins cher dans {r} km est maintenant à EUR {p} ({cents} centimes de moins qu'avant, EUR {old}) chez {name}, {city} (env. {km} km). Indicatif, source ANWB.",
        "warn": "Votre alerte prix expire dans 10 jours. Envoyez /renew pour la prolonger, sinon j'efface vos données.",
        "bye": "Votre alerte prix a expiré et vos données sont effacées. Renvoyez votre position pour recommencer.",
    },
    "en": {
        "first": "Now: cheapest {fuel} within {r} km: EUR {p} at {name}, {city} (about {km} km). Indicative, source ANWB without a timestamp per price. I tell you when it drops by 3 cents or more. /stop deletes everything.",
        "drop": "Drop: cheapest {fuel} within {r} km is now EUR {p} ({cents} cents lower than before, EUR {old}) at {name}, {city} (about {km} km). Indicative, source ANWB.",
        "warn": "Your price alert expires in 10 days. Send /renew to extend it, otherwise I delete your data.",
        "bye": "Your price alert expired and your data is deleted. Send your location again to start over.",
    },
}


def km(la1, lo1, la2, lo2):
    p = math.pi / 180
    a = math.sin((la2 - la1) * p / 2) ** 2 + math.cos(la1 * p) * math.cos(la2 * p) * math.sin((lo2 - lo1) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(a))


def floors(stations):
    """Per fuel: the lowest price we believe (MIN_REL x national median of the plausible prices)."""
    out = {}
    for f, ok in FUEL.items():
        ps = [p["price"] for s in stations for p in s["prices"] if p.get("plausible") is not False and ok(p)]
        out[f] = MIN_REL * statistics.median(ps) if ps else 0
    return out


def cheapest(stations, lat, lon, fuel, radius, floor=0):
    """Lowest believable price within radius km (ties: nearest), or None."""
    best = None
    for s in stations:
        d = km(lat, lon, s["lat"], s["lon"])
        if d > radius:
            continue
        for p in s["prices"]:
            if p.get("plausible") is False or not FUEL[fuel](p) or p["price"] < floor:
                continue
            key = (p["price"], d)
            if best is None or key < best[0]:
                best = (key, {"price": p["price"], "name": s.get("name") or s.get("brand") or "?", "city": s.get("city") or "", "km": d})
    return best[1] if best else None


def decide(sub, best, today):
    """-> (kind, new_base). kind: 'first' | 'drop' | None. At most one message a day; a rise silently raises the base so the next drop is measured from it."""
    if best is None:
        return None, sub["base"]
    base, price = sub["base"], best["price"]
    if base is None:
        return "first", price
    if sub["sent_day"] == today:
        return None, base
    if round(base - price, 4) >= DROP:
        return "drop", price
    return None, max(base, price)


def eur(v, lang):
    s = f"{v:.2f}"
    return s if lang == "en" else s.replace(".", ",")


def message(lang, kind, sub, best):
    f = sub["fuel"]
    return MSG[lang][kind].format(fuel=NAME[lang][f], r=sub["radius"], p=eur(best["price"], lang), name=best["name"], city=best["city"],
                                  km=max(1, round(best["km"])), old=eur(sub["base"] or best["price"], lang),
                                  cents=round(((sub["base"] or best["price"]) - best["price"]) * 100))


def run(subs, stations, today, send):
    """Pure core. send(chat_id, text) -> 'ok' | 'gone' (blocked/unknown chat) | 'stop' (rate limit: end the run) | anything else = temporary failure. Returns (row updates, ids to delete, messages sent)."""
    rows, drop, sent = [], [], 0
    fl = floors(stations)
    for sub in subs:
        lang = sub["lang"] if sub["lang"] in MSG else "nl"
        age = (today - date.fromisoformat(sub["since"])).days
        if age >= EXPIRE_DAYS:
            send(sub["chat_id"], MSG[lang]["bye"])
            drop.append(sub["chat_id"])
            continue
        warned = sub["warned"]
        if age >= WARN_DAYS and not warned:
            res = send(sub["chat_id"], MSG[lang]["warn"])
            if res == "stop":
                break
            if res == "gone":
                drop.append(sub["chat_id"])
                continue
            if res == "ok":          # anything else (a hiccup) is tried again at the next run
                warned = 1
                sent += 1
        best = cheapest(stations, sub["lat"], sub["lon"], sub["fuel"], sub["radius"], fl[sub["fuel"]])
        kind, base = decide(sub, best, today.isoformat())
        sent_day = sub["sent_day"]
        if kind:
            res = send(sub["chat_id"], message(lang, kind, sub, best))
            if res == "stop":
                break
            if res == "gone":
                drop.append(sub["chat_id"])
                continue
            if res != "ok":          # a hiccup: leave the row untouched, the next run tries again
                continue
            sent += 1
            sent_day = today.isoformat()
        if (base, sent_day, warned) != (sub["base"], sub["sent_day"], sub["warned"]):
            rows.append({"chat_id": sub["chat_id"], "base": base, "sent_day": sent_day, "warned": warned})
    return rows, drop, sent


def fresh(doc, now):
    """None when be.json may be used, else the reason it may not."""
    m = doc.get("meta", {})
    if m.get("status") != "ok":
        return f"scrape status {m.get('status')}"
    if m.get("priced_count", 0) < MIN_N:
        return f"only {m.get('priced_count')} priced stations"
    try:
        age = (now - datetime.fromisoformat(m["fetched_at"])).total_seconds() / 3600
    except (KeyError, ValueError):
        return "no fetched_at"
    return f"data is {age:.1f} h old" if age > MAX_AGE_H else None


def api(method, path, secret, body=None):
    cmd = ["curl", "-sS", "-f", "-m", "30", "-X", method, "-H", f"Authorization: Bearer {secret}", "-H", "Content-Type: application/json", SITE + path]
    if body is not None:
        cmd += ["--data-binary", "@-"]
    r = subprocess.run(cmd, input=json.dumps(body).encode() if body is not None else None, capture_output=True)
    if r.returncode != 0:
        raise RuntimeError(f"{method} {path} failed (curl {r.returncode})")   # never print the command: it holds the secret
    return json.loads(r.stdout)


def tg_send(token, chat_id, text):
    req = urllib.request.Request(f"https://api.telegram.org/bot{token}/sendMessage", data=json.dumps({"chat_id": chat_id, "text": text}).encode(),
                                 headers={"Content-Type": "application/json"})
    try:
        urllib.request.urlopen(req, timeout=20).read()
        return "ok"
    except urllib.error.HTTPError as e:
        return "stop" if e.code == 429 else "gone" if e.code in (400, 403) else "retry"
    except OSError:
        return "retry"


def main(argv):
    dry = "--dry-run" in argv
    token, secret = os.environ.get("TG_BOT_TOKEN"), os.environ.get("TG_JOB_SECRET")
    if not token or not secret:
        print("TG_BOT_TOKEN / TG_JOB_SECRET not set: nothing to do")
        return 0
    subs = api("GET", "/api/tg/subs", secret)["rows"]
    print(f"{len(subs)} subscriptions")
    if not subs:
        return 0
    raw = fetch(f"{SITE}/be.json")
    doc = json.loads(raw) if raw else {}
    why = fresh(doc, datetime.now(timezone.utc)) if doc else "be.json not reachable"
    if why:
        print(f"skip: {why}")
        return 0
    sender = (lambda c, t: (print(f"[dry-run] -> {c}: {t[:90]}"), "ok")[1]) if dry else (lambda c, t: tg_send(token, c, t))
    rows, drop, sent = run(subs, doc["stations"], datetime.now(timezone.utc).date(), sender)
    print(f"sent {sent}, updated {len(rows)}, dropped {len(drop)}")
    if not dry and (rows or drop):
        api("POST", "/api/tg/done", secret, {"rows": rows, "drop": drop})
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
