"""/de/spritpreisdeckel/: the German maximum fuel price explained, with current value, history and station statistics.
Numbers appear only from web/de_price_cap.json (official values) and only while valid; nothing is estimated."""
from datetime import datetime
from html import escape
from statistics import mean

import cap_import

NAMES = (("e5", "Super E5"), ("e10", "Super E10"), ("diesel", "Diesel"))
FAQ = [
    ("Wann gilt der Deckel?", "Der erste Höchstpreis gilt ab Mittwoch, 6. Januar 2027, 12 Uhr. Die Verordnung läuft vorläufig bis 30. April 2027; eine Verlängerung um jeweils bis zu drei Monate ist möglich, längstens bis 31. Dezember 2027."),
    ("Wer legt den Wert fest?", "Die Markttransparenzstelle für Kraftstoffe (MTS-K) beim Bundeskartellamt berechnet ihn montags bis freitags aus Großhandelspreisen, einer festen Marge und der Mehrwertsteuer. Ein neuer Wert gilt ab 12 Uhr."),
    ("Für welche Sorten?", "Für Super E5, Super E10 und Diesel, jeweils mit eigenem Wert. Andere Sorten wie Super Plus oder LPG sind nach derzeitigem Stand nicht erfasst."),
    ("Warum ist die Autobahn teurer?", "An Tankstellen direkt an der Bundesautobahn darf der Höchstpreis um 35 Cent je Liter höher sein. Autohöfe an der Ausfahrt zählen nach derzeitigem Stand nicht dazu."),
    ("Ist das der Preis an jeder Tankstelle?", "Nein. Es ist eine Obergrenze, kein Festpreis. Günstiger ist immer erlaubt, deshalb lohnt sich der Vergleich weiter."),
    ("Warum zeigt eine Tankstelle mehr an?", "Ein angezeigter Preis kann veraltet oder falsch übermittelt sein. EuroFuelPrices ist keine Behörde und stellt keine Verstöße fest; maßgeblich ist der Preis an der Zapfsäule."),
]
eur = lambda m: f"{m / 1000:.3f}".rstrip("0").replace(".", ",") + " €"   # noqa: E731
local = lambda iso: datetime.fromisoformat(iso.replace("Z", "+00:00")).astimezone(cap_import.BERLIN)   # noqa: E731


def history(store):
    """Step chart (a maximum holds until the next one: never interpolated) plus the table behind it."""
    rows = sorted(store.get("caps") or [], key=lambda r: (r["valid_from"], r["published_on"])) if store.get("enabled") else []
    rows = list({r["valid_from"]: r for r in rows}.values())    # a corrected publication replaces the older one
    if not rows:
        return ""
    body = "".join(f'<tr><td>{local(r["valid_from"]):%d.%m.%Y %H:%M}</td>' + "".join(f'<td class="p">{eur(r["regular"][f])}</td>' for f, _ in NAMES) + "</tr>"
                   for r in reversed(rows))
    table = f'<div class="tw"><table><thead><tr><th>Gültig ab</th>{"".join(f"<th>{n}</th>" for _, n in NAMES)}</tr></thead><tbody>{body}</tbody></table></div>'
    if len(rows) < 2:
        return "<h2>Verlauf</h2>" + table
    W, H, L, B = 640, 200, 44, 20
    t = [local(r["valid_from"]).timestamp() for r in rows]
    vals = [r["regular"][f] for r in rows for f, _ in NAMES]
    lo, hi = min(vals) - 50, max(vals) + 50
    px = lambda s: L + (W - L - 10) * (s - t[0]) / (t[-1] + 86400 - t[0])   # noqa: E731
    py = lambda v: 10 + (H - 10 - B) * (1 - (v - lo) / (hi - lo))           # noqa: E731
    lines = ""
    for (f, name), colour in zip(NAMES, ("var(--blue)", "var(--text3)", "var(--amber)")):
        d = f'M{px(t[0]):.1f} {py(rows[0]["regular"][f]):.1f}' + "".join(f' H{px(s):.1f} V{py(r["regular"][f]):.1f}' for s, r in zip(t[1:], rows[1:])) + f" H{W - 10}"
        lines += f'<path d="{d}" fill="none" stroke="{colour}" stroke-width="2"><title>{name}</title></path>'
    axis = "".join(f'<text x="{L - 6}" y="{py(v) + 4:.1f}" text-anchor="end" font-size="11" fill="var(--text3)">{v / 1000:.2f}</text>' for v in (lo, hi))
    legend = " &nbsp; ".join(f'<span style="color:{c}">&#9632;</span> {n}' for (_, n), c in zip(NAMES, ("var(--blue)", "var(--text3)", "var(--amber)")))
    return (f'<h2>Verlauf</h2><div class="tw" style="padding:10px"><svg viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="Verlauf der Höchstpreise">{axis}{lines}</svg>'
            f'<div class="sub">{legend}</div></div>{table}')


def statistics(store, stations):
    """Share of stations at most 2 ct under the maximum and the mean distance, motorway separately. Only prices at or under it."""
    rows = []
    for f, name in NAMES:
        for motorway, where in ((False, "Ohne Autobahn"), (True, "Autobahn")):
            d = [x for s in stations if bool(s.get("motorway")) is motorway for p in s.get("prices") or []
                 if p.get("fuel_type") == f.upper() and p.get("plausible") is not False and (x := cap_import.below_mills(store, s, p)) is not None]
            if len(d) >= 30:   # fewer is not a statistic
                rows.append(f'<tr><td class="n">{name}<span class="sub">{where}</span></td><td>{len(d)}</td>'
                            f'<td>{round(100 * sum(x <= 20 for x in d) / len(d))} %</td><td>{mean(d) / 10:.1f} ct</td></tr>'.replace(".", ",", 1))
    if not rows:
        return ""
    return ('<h2>Wie nah liegen die Tankstellen am Deckel?</h2><div class="tw"><table><thead><tr><th>Sorte</th><th>Preise</th><th>höchstens 2 ct darunter</th>'
            f'<th>mittlerer Abstand</th></tr></thead><tbody>{"".join(rows)}</tbody></table></div>'
            '<p class="sub">Nur Preise am oder unter dem Höchstpreis, der beim Abruf galt.</p>')


def body(store, stations, now):
    row = cap_import.current(store, now)
    if row:
        li = lambda p: "".join(f"<li>{n}: <strong>{eur(p[f])}</strong></li>" for f, n in NAMES)   # noqa: E731
        head = (f'<h2>Aktueller Höchstpreis (seit {local(row["valid_from"]):%d.%m.%Y, %H:%M} Uhr)</h2><ul>{li(row["regular"])}</ul>'
                f'<p>An der Autobahn:</p><ul>{li(row["motorway"])}</ul>')
    else:
        head = '<h2>Aktueller Höchstpreis</h2><p class="note">Noch kein gültiger amtlicher Wert verfügbar.</p>'
    faq = "<h2>Häufige Fragen</h2>" + "".join(f"<h3>{escape(q)}</h3><p>{escape(a)}</p>" for q, a in FAQ)
    return (head + history(store) + statistics(store, stations) + faq
            + '<p class="sub">Quelle der Höchstpreise: MTS-K, Bundeskartellamt. Angaben ohne Gewähr, keine Rechtsberatung.</p>')
