import os
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import seed_alerts as sa  # noqa: E402


class ExpiredCaps(unittest.TestCase):
    def test_live_seeds_are_expired_in_december_2026_and_fresh_when_new(self):
        late = sa.expired_caps(date(2026, 12, 3))
        self.assertEqual(sorted(a["cc"] for a in late), ["AL", "IL"])
        self.assertEqual(sa.expired_caps(date(2026, 10, 8)), [])

    def test_unreadable_seed_is_reported_not_raised(self):
        d = Path(tempfile.mkdtemp())
        (d / "il_cap.json").write_text("{bad", encoding="utf-8")
        out = sa.expired_caps(date(2026, 12, 3), d)
        self.assertEqual({a["reason"] for a in out}, {"seed unreadable"}); self.assertEqual(len(out), 2)


if __name__ == "__main__":
    unittest.main()
