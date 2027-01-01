"""Build the website snapshot locally. Treat every upstream value as plain text."""

import argparse
import csv
import json
import re
from collections import Counter
from datetime import date, datetime, timedelta
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data"
CATEGORIES = {"desktop", "own-computer", "messaging", "computer-use", "harness",
              "phone", "second-brain"}
DEFAULTS = {
    "qualifies": "unsure",
    "qualifies_reason": "unknown",
    "install_command": "unknown",
    "uninstall_command": "unknown",
    "channels": ["unknown"],
    "access_requested": ["unknown"],
    "headless": "unknown",
    "parent_project": "unknown",
    "verified_at": "unknown",
}


def validate(repo, review):
    def require(ok, field):
        if not ok:
            raise ValueError(f"{repo}: invalid {field}")

    for field, default in DEFAULTS.items():
        value = review.get(field)
        require(isinstance(value, type(default)) and value, field)
        if isinstance(default, list):
            require(all(isinstance(s, str) and s.strip() for s in value), field)
            require("unknown" not in value or value == ["unknown"], field)

    require(review["qualifies"] in {"yes", "no", "unsure"}, "qualifies")
    require(review["qualifies_reason"] != "unknown", "qualifies_reason")
    require(review["headless"] in {"yes", "no", "unknown"}, "headless")
    require(review["reviewed_category"] in CATEGORIES | {"unknown"}, "reviewed_category")
    for key in ("readme_commit", "activity_commit"):
        require(re.fullmatch(r"(?:[0-9a-f]{40}|[0-9a-f]{64})", review[key]), key)
    checked = date.fromisoformat(review["verified_at"])
    committed = datetime.fromisoformat(review["committed_at"].replace("Z", "+00:00")).date()
    require(committed <= checked, "committed_at")
    if review["qualifies"] == "yes":
        require(checked - committed <= timedelta(days=90), "90-day activity")


def build():
    with (DATA / "agents.csv").open(encoding="utf-8", newline="") as source:
        rows = list(csv.DictReader(source))
    reviews = json.loads((DATA / "reviews.json").read_text(encoding="utf-8"))
    repos = {row["repo"] for row in rows}
    if len({repo.casefold() for repo in repos}) != len(rows):
        raise ValueError("Duplicate CSV repository")
    if reviews.keys() - repos:
        raise ValueError(f"Reviews absent from CSV: {reviews.keys() - repos}")
    result = []
    changes = rebrands = 0
    for row in rows:
        repo = row["repo"]
        if row["category"] not in CATEGORIES or row.keys() & (DEFAULTS.keys() | {"verified"}):
            raise ValueError(f"{repo}: unexpected CSV category or column conflict")
        row["stars"] = int(row["stars"])
        review = reviews.get(repo)
        if review is not None:
            validate(repo, review)
            changes += review["reviewed_category"] not in {"unknown", row["category"]}
            parent = review["rebrand_of"]
            if parent != "unknown":
                if parent not in repos or parent == repo:
                    raise ValueError(f"{repo}: invalid rebrand_of")
                rebrands += 1
        fields = DEFAULTS if review is None else {k: review[k] for k in DEFAULTS}
        result.append({**row, "verified": review is not None, **fields})
    counts = Counter(r["qualifies"] for r in reviews.values())
    print(f"{len(rows)} candidates, {len(reviews)} reviewed: {dict(counts)}")
    print(f"{changes} category corrections, {rebrands} confirmed rebrands")
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail if output differs")
    args = parser.parse_args()
    target = DATA / "agents.json"
    content = json.dumps(build(), indent=2, ensure_ascii=False) + "\n"
    if args.check:
        if not target.exists() or target.read_text(encoding="utf-8") != content:
            raise SystemExit("Stale agents.json. Run python3 scripts/build_agents.py")
    else:
        target.write_text(content, encoding="utf-8")
