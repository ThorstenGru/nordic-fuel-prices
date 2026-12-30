import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import seo_pages as sp  # noqa: E402

NOW = datetime(2026, 12, 30, 12, tzinfo=timezone.utc)
CFG = dict(lang="de", currency="EUR", sym="€", fuels=[("DIESEL", "Diesel")], cheapest=["DIESEL"])


def station(name, price, source):
    return {"name": name, "brand": name, "source": source, "prices": [{"fuel_type": "DIESEL", "price": price, "currency": "EUR", "unit": "L"}]}


def test_price_lead_uses_official_prices_only():
    rows = [(station("Cheap", 1.10, "anwb"), 0.0), (station("Real", 1.60, "e-control.at"), 0.0)]
    lead = sp.price_lead("at", CFG, rows, NOW, NOW)
    assert "Real" in lead and "Cheap" not in lead
    assert sp.price_lead("se", CFG, rows, NOW, NOW) == ""
    assert sp.price_lead("at", CFG, rows[:1], NOW, NOW) == ""


def test_bing_snapshot_is_read():
    assert "be-fr/couvin" in sp.bing_pages()


def test_town_left_out_of_sitemap_still_gets_a_redirect(tmp_path, monkeypatch):
    monkeypatch.setattr(sp, "TREND_BASE", "x")
    monkeypatch.setattr(sp, "_prev_json", lambda u: '{"smalltown": "2026-12-30"}' if u.endswith("towns.json") else None)
    sp.retire_missing("at", tmp_path, "https://eurofuelprices.com/at/")
    assert (tmp_path / "smalltown" / "index.html").exists()
