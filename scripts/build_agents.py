"""Build the website snapshot locally. Treat every upstream value as plain text."""

import argparse
import csv
import json
import re
from collections import Counter
from datetime import date, datetime, timedelta
from pathlib import Path

CSV_FIELDS = ("name", "repo", "category", "stars", "last_push", "license",
              "language", "live_90d", "benchmarks", "description", "review")
REPOSITORY = re.compile(r"[A-Za-z0-9-]+/[A-Za-z0-9_.-]+")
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


def unique_object(pairs):
    """Reject duplicate keys before the JSON decoder can discard evidence."""
    obj = {}
    for key, value in pairs:
        if key in obj:
            raise ValueError(f"Duplicate JSON key: {key}")
        obj[key] = value
    return obj


def validate(repo, review):
    def require(ok, field):
        if not ok:
            raise ValueError(f"{repo}: invalid {field}")

    require(isinstance(review, dict), "review")
    required = {"reviewed_category", "rebrand_of", "readme_commit", "activity_commit",
                "committed_at"} | DEFAULTS.keys()
    optional = {"activity_branch", "evidence_notes", "install_source", "readme_path",
                "license_path", "install_lines", "evidence_lines"}
    require(required <= review.keys(), "missing review fields")
    require(review.keys() <= required | optional, "unexpected review fields")
    for field, default in DEFAULTS.items():
        value = review.get(field)
        require(isinstance(value, type(default)) and value, field)
        if isinstance(default, list):
            require(all(isinstance(s, str) and s.strip() for s in value), field)
            require("unknown" not in value or value == ["unknown"], field)
            require(len(set(value)) == len(value), field)
        else:
            require(value.strip(), field)

    for key in review.keys() - DEFAULTS.keys() - {"install_lines", "evidence_lines"}:
        require(isinstance(review[key], str) and review[key].strip(), key)
    for key in ("readme_path", "install_source", "license_path"):
        if key in review:
            path = review[key]
            require(not set(path.split("/")) & {"", ".", ".."} and
                    not any(c in path for c in "\\?#:\r\n"), key)
    if "install_lines" in review:
        lines = review["install_lines"]
        require(review["install_command"] != "unknown" and isinstance(lines, list)
                and lines and all(type(n) is int and n > 0 for n in lines)
                and lines == sorted(set(lines)), "install_lines")
    if "evidence_lines" in review:
        evidence = review["evidence_lines"]
        labels = set(review["channels"] + review["access_requested"]) - {"unknown"}
        if review["headless"] != "unknown":
            labels.add("headless")
        require(isinstance(evidence, dict) and evidence and evidence.keys() <= labels
                and all(type(n) is int and n > 0 for n in evidence.values()), "evidence_lines")
    parent = review["parent_project"]
    require(parent == "unknown" or (REPOSITORY.fullmatch(parent)
            and parent.casefold() != repo.casefold()), "parent_project")
    if review["activity_commit"] != review["readme_commit"]:
        require(review.get("activity_branch") not in (None, "unknown"), "activity_branch")

    require(review["qualifies"] in {"yes", "no", "unsure"}, "qualifies")
    require(review["qualifies_reason"] != "unknown", "qualifies_reason")
    require(review["headless"] in {"yes", "no", "unknown"}, "headless")
    require(review["reviewed_category"] in CATEGORIES | {"unknown"}, "reviewed_category")
    for key in ("readme_commit", "activity_commit"):
        require(re.fullmatch(r"(?:[0-9a-f]{40}|[0-9a-f]{64})", review[key]), key)
    require(re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", review["verified_at"]), "verified_at")
    require(re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z",
                         review["committed_at"]), "committed_at")
    checked = date.fromisoformat(review["verified_at"])
    committed = datetime.fromisoformat(review["committed_at"].replace("Z", "+00:00")).date()
    require(committed <= checked, "committed_at")
    if review["qualifies"] == "yes":
        require(checked - committed <= timedelta(days=90), "90-day activity")


def build(data=DATA):
    with (data / "agents.csv").open(encoding="utf-8", newline="") as source:
        reader = csv.DictReader(source)
        if reader.fieldnames != list(CSV_FIELDS):
            raise ValueError("Unexpected CSV header")
        rows = list(reader)
    if not rows or any(None in row or None in row.values() for row in rows):
        raise ValueError("Empty or malformed CSV")
    reviews = json.loads((data / "reviews.json").read_text(encoding="utf-8"),
                         object_pairs_hook=unique_object)
    if not isinstance(reviews, dict):
        raise ValueError("Expected reviews keyed by repository")
    repos = {row["repo"] for row in rows}
    if len({repo.casefold() for repo in repos}) != len(rows):
        raise ValueError("Duplicate CSV repository")
    if reviews.keys() - repos:
        raise ValueError(f"Reviews absent from CSV: {reviews.keys() - repos}")
    result = []
    changes = rebrands = 0
    for row in rows:
        repo = row["repo"]
        if not REPOSITORY.fullmatch(repo):
            raise ValueError(f"Invalid CSV repository: {repo}")
        if row["category"] not in CATEGORIES or not re.fullmatch("[0-9]+", row["stars"]):
            raise ValueError(f"{repo}: unexpected CSV category or star count")
        row["stars"] = int(row["stars"])
        review = reviews.get(repo)
        if repo in reviews:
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
