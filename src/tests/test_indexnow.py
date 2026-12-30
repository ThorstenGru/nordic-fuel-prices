import io
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import indexnow  # noqa: E402


def test_each_url_once_a_day_in_small_batches(tmp_path, monkeypatch):
    all_urls = [f"u{i}" for i in range(25)]
    sent = []

    class Ok(io.BytesIO):
        status = 200

    def fake_open(req, timeout):
        sent.append(json.loads(req.data)["urlList"])
        return Ok()

    state = tmp_path / "indexnow_state.json"
    monkeypatch.setattr(indexnow, "DATA", tmp_path)
    monkeypatch.setattr(indexnow, "urls", lambda: all_urls)
    monkeypatch.setattr(indexnow, "_prev_json", lambda url: state.read_text() if state.exists() else None)
    monkeypatch.setattr(indexnow.urllib.request, "urlopen", fake_open)
    for _ in range(4):
        indexnow.main()
    assert [len(b) for b in sent] == [10, 10, 5]
    assert sum(sent, []) == all_urls
