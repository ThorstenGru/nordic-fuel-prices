"""/de/energiekostenvergleich/: the official German energy cost comparison per 100 km (BMWE, quarterly), from seed/de_energy_costs.json.
shortcut: the file is updated by hand when the ministry publishes a new quarter."""
import json
from html import escape
from pathlib import Path

DATA = Path(__file__).parent / "seed" / "de_energy_costs.json"
num = lambda v, d=2: f"{v:.{d}f}".replace(".", ",")   # noqa: E731
use = lambda r: f"{r['use']:g}".replace(".", ",")   # noqa: E731


def body(doc=None):
    doc = doc or json.loads(DATA.read_text(encoding="utf-8"))
    out = (f'<p class="lede">Was kosten 100 km je nach Antrieb? Amtlicher Vergleich des Bundeswirtschaftsministeriums, Stand {escape(doc["period"])}.</p>'
           '<p class="note">Die Preise sind Durchschnittswerte des Zeitraums, keine aktuellen Preise an der Tankstelle. Spätere Steueränderungen sind nicht enthalten.</p>')
    for g in doc["groups"]:
        # two columns only: on a phone the cost must be visible without scrolling sideways
        rows = "".join(f'<tr><td class="n">{escape(r["fuel"])}<span class="sub">{use(r)} {r["unit"]} × {num(r["price"], 3)} €</span></td>'
                       f'<td class="p">{num(r["cost"])} €</td></tr>' for r in sorted(g["rows"], key=lambda r: r["cost"]))
        out += (f'<h2>{escape(g["name"])}</h2><div class="tw"><table><thead><tr><th>Antrieb (Verbrauch × Preis)</th>'
                f'<th>je 100 km</th></tr></thead><tbody>{rows}</tbody></table></div>')
    return out + (f'<p class="sub">Quelle: <a href="{escape(doc["url"])}" rel="noopener">{escape(doc["source"])}</a> ({escape(doc["licence"])}). '
                  'Nur Energiekosten, ohne Anschaffung, Steuer oder Wartung.</p>')
