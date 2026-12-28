"""Autonomous Facebook routine for the Euro Fuel Prices Page. Runs on GitHub Actions; needs no computer, app or person.

    python tools/fb_bot.py post [--dry-run] [--format ranking|border-pair|quiz|feature|spotlight|local-ask] [--nolink]   # one post a day (text + share card), logged in docs/facebook/post_log.csv; --format = a one-off of that format
    python tools/fb_bot.py replies [--dry-run]   # answers "comment your town" comments with the cheapest stations within 10 km

Environment: FB_PAGE_ID and FB_PAGE_TOKEN (a PAGE access token, GitHub secrets). Without them the script exits quietly (exit 0), so the
workflow can be installed before the secrets exist. Every call is made with the Page token, so posts and replies come from the Page itself;
`verify_page` aborts if the token is not the Euro Fuel Prices Page. Replies: one per comment, only to comments that name a town we cover,
at most MAX_REPLIES per run, never to the Page's own comments; nothing about commenters is stored except the comment id.
"""
import csv
import os
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fb_daily  # noqa: E402
import fb_graph  # noqa: E402
import fb_local  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
LOG = fb_daily.LOG
REPLIED = ROOT / "docs" / "facebook" / "replied.csv"
MAX_REPLIES = 15
MAX_REPLIES_PER_DAY = 60        # all runs of one day together (replied.csv rows of today); commenters are not stored, so there is no per-person cap
MAX_LIKES = 40                  # per hourly run
LOG_FIELDS = ["date", "format", "key", "post_id"]


def _fix_header():
    """The log was first written with 3 columns; later rows carry a 4th (post_id) that DictReader dropped, so comment replies never found a post to read.
    Rewrites the header line when it is the old one; the rows stay as they are (old rows have an empty post_id)."""
    if not LOG.exists():
        return
    text = LOG.read_text(encoding="utf-8")
    first, _, rest = text.partition(chr(10))
    if first.strip() != ",".join(LOG_FIELDS):
        LOG.write_text(",".join(LOG_FIELDS) + chr(10) + rest, encoding="utf-8", newline=chr(10))


def append_log(row: dict):
    _fix_header()
    new = not LOG.exists()
    with LOG.open("a", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=LOG_FIELDS, extrasaction="ignore", lineterminator="\n")
        if new:
            w.writeheader()
        w.writerow({k: row.get(k, "") for k in LOG_FIELDS})


def read_replied() -> set:
    if not REPLIED.exists():
        return set()
    with REPLIED.open(encoding="utf-8", newline="") as f:
        return {r["comment_id"] for r in csv.DictReader(f)}


def replied_on(day) -> int:
    if not REPLIED.exists():
        return 0
    with REPLIED.open(encoding="utf-8", newline="") as f:
        return sum(1 for r in csv.DictReader(f) if r.get("outcome") == "replied" and r.get("date") == day.isoformat())


def append_replied(comment_id: str, outcome: str):
    new = not REPLIED.exists()
    with REPLIED.open("a", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        if new:
            w.writerow(["comment_id", "date", "outcome"])
        w.writerow([comment_id, date.today().isoformat(), outcome])


def creds():
    pid, tok = os.environ.get("FB_PAGE_ID", ""), os.environ.get("FB_PAGE_TOKEN", "")
    if not pid or not tok:
        print("fb_bot: FB_PAGE_ID / FB_PAGE_TOKEN not set - nothing to do")
        return None
    return pid, tok


def run_post(dry: bool, graph=fb_graph, today=None, force=None, nolink=False) -> int:
    today = today or date.today()
    c = creds()
    if not c and not dry:
        return 0
    pid, tok = c or ("", "")
    if c:
        print(f"fb_bot: token belongs to Page '{graph.verify_page(pid, tok)}'")   # read-only check, also in a dry run; aborts for any other account
    audience = graph.follower_cities(pid, tok) if c else {}
    res = fb_daily.build(today, Path("."), audience=audience, download=False, force=force or None, nolink=nolink)
    if "skip" in res:
        print(f"fb_bot: skip - {res['skip']}")
        if res["skip"] != "already posted today":
            seen = any(r.get("date") == today.isoformat() and r.get("format") == "skip" and r.get("key") == res["skip"] for r in fb_daily.read_log())
            if not dry and not seen:   # runs every 15 min now: log each skip reason once a day
                append_log({"date": today.isoformat(), "format": "skip", "key": res["skip"]})
        return 0
    print(f"fb_bot: {res['format']} / {res['key']}\n{res['text']}")
    if dry:
        return 0
    if not force:   # a one-off forced format is meant to be an extra post
        try:
            existing = graph.photo_posted_on(pid, tok, today.isoformat())
        except Exception as e:  # noqa: BLE001 - the check is a safety net: if it cannot run, post as before
            existing = ""
            print(f"fb_bot: could not check the Page feed ({type(e).__name__}); posting")
        if existing:
            append_log({**res, "post_id": existing})
            print(f"fb_bot: the Page already has a photo post today ({existing}); logged it, not posting again")
            return 0
    post_id = graph.post_photo(pid, tok, res["text"], res["image_url"])
    append_log({**res, "post_id": post_id})
    print(f"fb_bot: posted {post_id}")
    return 0


def run_replies(dry: bool, graph=fb_graph, fetch=fb_daily.fetch, today=None) -> int:
    today = today or date.today()
    c = creds()
    if not c:
        return 0
    pid, tok = c
    # every post invites a town in the comments now (not only the Saturday ask), so every recent post with an id is read
    _fix_header()
    asks = [r for r in fb_daily.read_log() if r.get("format") not in (None, "skip") and r.get("post_id") and (today - date.fromisoformat(r["date"])).days <= 4]
    if not asks:
        print("fb_bot: no recent post to read comments on")
        return 0
    graph.verify_page(pid, tok)
    budget = min(MAX_REPLIES, MAX_REPLIES_PER_DAY - replied_on(today))
    done, sent, cache, likes, unread = read_replied(), 0, {}, 0, 0      # one download per country file per run, not one per comment
    for post in asks:
        try:
            comments = graph.get_comments(post["post_id"], tok)
        except fb_graph.GraphError as e:                                  # a deleted post must not stop the answers under the others
            print(f"fb_bot: comments of {post['post_id']} not readable: {e}")
            unread += 1
            continue
        for cm in comments:
            cid = cm.get("id")
            if not cid or cid in done or str((cm.get("from") or {}).get("id", "")) == str(pid):
                continue
            if not dry and likes < MAX_LIKES:
                likes += graph.like(cid, tok)                         # interaction: the Page likes every new comment it reads
            m = fb_local.match_comment(cm.get("message", ""))
            text = fb_local.answer_for(m[0], m[1], fetch, cache=cache, lang=fb_local.comment_lang(cm.get("message", ""))) if m else None
            if not text:
                if not dry:
                    append_replied(cid, "no-match")
                continue
            if sent >= budget:
                return 0
            print(f"fb_bot: reply to {cid}: {text[:80]}...")
            if not dry:
                try:
                    graph.reply(cid, tok, text)
                except fb_graph.GraphError as e:                          # comment deleted meanwhile: the next run looks again
                    print(f"fb_bot: reply to {cid} failed: {e}")
                    continue
                append_replied(cid, "replied")
            sent += 1
    print(f"fb_bot: {sent} replies")
    return 1 if unread == len(asks) else 0      # nothing readable at all is a real fault


def run_selftest(graph=fb_graph) -> int:
    """Checks every permission the routine needs without publishing anything: verifies the Page token, reads the feed and the comments
    API, creates an UNPUBLISHED photo (pages_manage_posts) and deletes it again."""
    c = creds()
    if not c:
        return 0
    pid, tok = c
    print(f"fb_bot: token belongs to Page '{graph.verify_page(pid, tok)}'")
    feed = graph.call("GET", f"{pid}/feed", tok, {"limit": "1"})
    print(f"fb_bot: feed readable ({len(feed.get('data', []))} item)")
    pid_unpub = graph.post_photo(pid, tok, "selftest (never published)", fb_daily.SITE + "/og-image.png", published=False)
    print(f"fb_bot: unpublished photo created: {bool(pid_unpub)}")
    if pid_unpub:
        print(f"fb_bot: unpublished photo deleted: {graph.delete(pid_unpub.split('_')[-1], tok)}")
    print("fb_bot: selftest OK")
    return 0


def main() -> int:
    a = sys.argv[1:]
    dry = "--dry-run" in a
    mode = next((x for x in a if not x.startswith("--")), "")
    try:
        if mode == "selftest":
            return run_selftest()
        if mode == "post":
            fmt = a[a.index("--format") + 1] if "--format" in a else None
            if fmt and fmt not in fb_daily.FORCE_WD:
                print(f"fb_bot: unknown --format {fmt}")
                return 2
            return run_post(dry, force=fmt, nolink="--nolink" in a)
        if mode == "replies":
            return run_replies(dry)
    except fb_graph.GraphError as e:
        print(f"fb_bot: {e}")
        return 1
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main())
