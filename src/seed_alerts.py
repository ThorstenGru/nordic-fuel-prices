"""Hand-kept price caps (IL, AL) switch themselves off after a fixed number of days. This lists the ones that have, so the run says so
(Actions warning + health.json) instead of the country quietly publishing no prices. Renewing a seed needs the current official figure."""
import json
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from scrapers.albania import CAP_MAX_AGE_DAYS as AL_MAX
from scrapers.israel import CAP_MAX_AGE_DAYS as IL_MAX

SEEDS = Path(__file__).resolve().parent / "seed"
CAPS = (("IL", "il_cap.json", "effective", IL_MAX), ("AL", "al_cap.json", "decision_date", AL_MAX))


def expired_caps(today: Optional[date] = None, seeds: Path = SEEDS) -> List[Dict[str, Any]]:
    today = today or datetime.now(timezone.utc).date()
    out = []
    for cc, name, field, limit in CAPS:
        try:
            d = datetime.fromisoformat(json.loads((seeds / name).read_text(encoding="utf-8"))[field]).date()
        except (OSError, ValueError, KeyError, TypeError):
            out.append({"cc": cc, "seed": name, "age_days": None, "limit_days": limit, "reason": "seed unreadable"})
            continue
        age = (today - d).days
        if age > limit:
            out.append({"cc": cc, "seed": name, "age_days": age, "limit_days": limit, "reason": "expired"})
    return out
