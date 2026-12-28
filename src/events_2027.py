"""Price changes 2027 from web/price_events.json for the generated pages: chart markers, notices, the calendar /europe/changes-2027/.
Only entries checked against a second source and already decided are public (same rule as the app preview, web/app.js PEV-PURE)."""
import json
from datetime import date, timedelta
from html import escape
from pathlib import Path

EVENTS = Path(__file__).resolve().parents[1] / "web" / "price_events.json"
CALENDAR = "/europe/changes-2027/"
BEFORE, AFTER = 7, 14                       # notice from 7 days before until 14 days after the change
TYPES = {"tax": "Tax or subsidy change", "cap_start": "Price cap starts", "cap_end": "Price cap ends", "rule_end": "Price rule ends", "none": "No change"}
STATUS = {"confirmed": "Decided", "auto_unless_extended": "Unless extended"}
# German fuel tax rebate (Tankrabatt); it started before the period the events file covers
EXTRA_MARKS = {"DE": [("2026-10-01", "Tankrabatt Start")]}
NOTICE = {"en": "{d}: tax or price rules change.", "sv": "{d}: skatt eller prisregler ändras.", "de": "{d}: Steuer oder Preisregeln ändern sich.",
          "da": "{d}: afgifter eller prisregler ændres.", "nb": "{d}: avgifter eller prisregler endres.", "fi": "{d}: verot tai hintasäännöt muuttuvat.",
          "fr": "{d} : changement de taxes ou de règles de prix.", "es": "{d}: cambian los impuestos o las reglas de precios.",
          "pt": "{d}: mudam os impostos ou as regras de preços.", "it": "{d}: cambiano tasse o regole sui prezzi.",
          "nl": "{d}: belasting of prijsregels veranderen.", "pl": "{d}: zmiana podatków lub zasad cen."}
MARK_TEXT = {"tax": "Steuer/Tax", "cap_start": "Deckel/Cap", "cap_end": "Deckel Ende/Cap end", "rule_end": "Regel/Rule"}


def published(path=EVENTS):
    try:
        events = json.loads(path.read_text(encoding="utf-8"))["events"]
    except (OSError, ValueError, KeyError):
        return []
    return [e for e in events if e.get("verification") == "multi" and e.get("status") in STATUS]


def amounts(e):
    """'petrol +0.018 EUR/l · diesel +0.018 EUR/l'; unknown stays 'amount unknown', never 0."""
    if e.get("type") != "tax":
        return ""
    cur = e.get("currency", "")
    one = lambda v: "amount unknown" if v is None else f"{v:+g} {cur}/l"   # noqa: E731
    return f"petrol {one(e.get('petrol_delta'))} · diesel {one(e.get('diesel_delta'))}"


def near(cc, today: date, events=None):
    events = published() if events is None else events
    return sorted((e for e in events if e["country"] == cc and e["type"] != "none"
                   and today - timedelta(days=AFTER) <= date.fromisoformat(e["date"]) <= today + timedelta(days=BEFORE)), key=lambda e: e["date"])


def notice_html(countries, today: date, lang="en", events=None):
    """[(cc, name)] -> notice block, '' when nothing is near. Amounts are upper limits at full pass-through."""
    lines = []
    for cc, name in countries:
        for d in sorted({e["date"] for e in near(cc, today, events)}):
            text = NOTICE.get(lang, NOTICE["en"]).format(d=date.fromisoformat(d).strftime("%d.%m.%Y"))
            sums = " · ".join(filter(None, (amounts(e) for e in near(cc, today, events) if e["date"] == d))) if lang == "en" else ""
            lines.append(f'{escape(name + ": ") if name else ""}{escape(text)}{escape(" " + sums) if sums else ""}')
    if not lines:
        return ""
    return f'<p class="note">{"<br>".join(lines)} <a href="{CALENDAR}">2027 →</a></p>'


def chart_marks(cc, first: str, last: str, events=None):
    """[(iso date, label)] inside the charted period, one per date."""
    marks = dict((d, t) for d, t in EXTRA_MARKS.get(cc, []))
    for e in (published() if events is None else events):
        if e["country"] == cc and e["type"] != "none":
            marks[e["date"]] = MARK_TEXT[e["type"]]
    return sorted((d, t) for d, t in marks.items() if first <= d <= last)


def calendar_body(names, events=None):
    events = sorted(published() if events is None else events, key=lambda e: (e["date"], e["country"]))
    opts = "".join(f'<option value="{cc}">{escape(names.get(cc, cc))}</option>' for cc in sorted({e["country"] for e in events}, key=lambda c: names.get(c, c)))
    st = "".join(f'<option value="{k}">{v}</option>' for k, v in STATUS.items())
    rows = "".join(
        f'<tr data-c="{e["country"]}" data-s="{e["status"]}"><td>{date.fromisoformat(e["date"]).strftime("%d %b %Y")}</td>'
        f'<td class="n">{escape(names.get(e["country"], e["country"]))}</td><td>{TYPES[e["type"]]}<span class="sub">{escape(amounts(e))}</span></td>'
        f'<td>{STATUS[e["status"]]}</td><td><a href="{escape(e.get("source_url", ""))}" rel="noopener nofollow">source</a>'
        + (f' · <a href="{escape(e["source_url_2"])}" rel="noopener nofollow">2</a>' if e.get("source_url_2") else "") + "</td></tr>"
        for e in events)
    return ('<h1>Fuel tax and price rule changes 2027</h1><p class="lede">Dates on which fuel taxes, subsidies or price caps change in Europe. '
            'Amounts are per litre incl. VAT if passed on in full; they are not a price forecast. Only entries confirmed by two sources are listed; '
            'countries without an entry are not necessarily unchanged.</p>'
            f'<p><select id="f-c" aria-label="Country"><option value="">All countries</option>{opts}</select> '
            f'<select id="f-s" aria-label="Status"><option value="">Any status</option>{st}</select></p>'
            '<div class="tw"><table><thead><tr><th>Date</th><th>Country</th><th>Change</th><th>Status</th><th>Source</th></tr></thead>'
            f'<tbody>{rows}</tbody></table></div><script src="/changes.js" defer></script>')
