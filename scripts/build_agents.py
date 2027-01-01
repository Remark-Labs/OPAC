"""Validate census sources and export CSV offline. Treat every upstream value as plain text."""

import argparse
import csv
import io
import json
import math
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


def remote_execution(command):
    """Classify documented shell idioms as text. Never expand or run them."""
    command = re.sub(r"(?:\\|\x60|&&|\|)\s*\n", lambda m: m[0].strip() + " ", command.lower())
    fetch = r"\b(?:curl|wget|iwr|irm|invoke-webrequest|invoke-restmethod|git\s+clone)\b"
    execute = (r"(?:\b(?:ba|da|z|k|fi)?sh\b|\b(?:sudo\s+)?(?:python[23]?|node|ruby|perl|"
               r"iex|invoke-expression|pwsh|powershell|source|eval|make)\b|\./)")
    runner = (r"\b(?:npx|bunx|uvx|(?:pnpm|yarn)\s+dlx|npm\s+exec|pipx\s+run|"
              r"uv\s+tool\s+run|(?:deno|uv)\s+run\s+https?://|helm\s+install\s+\S+\s+https?://|"
              r"(?:docker|podman)(?:[ -]compose\b[^;&|]*?)?\s+(?:run|up))\b")
    for line in command.splitlines():
        if re.search(runner, line):
            return True
        if re.search(execute + r".*?[<$]\(\s*" + fetch, line):
            return True
        download = re.search(fetch, line)
        if download and re.search(r"[|;&].*?" + execute, line[download.end():]):
            return True
    return False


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


def audit_export(data, reviews):
    with (data / "agents.csv").open(encoding="utf-8", newline="") as source:
        reader = csv.DictReader(source)
        if reader.fieldnames != list(CSV_FIELDS):
            raise ValueError("Unexpected CSV header")
        rows = list(reader)
    if not rows or any(None in row or None in row.values() for row in rows):
        raise ValueError("Empty or malformed CSV")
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


FILES = ("agents", "reviews", "queue", "benchmarks", "results")
AGENT_FIELDS = set(CSV_FIELDS) | DEFAULTS.keys() | {
    "id", "aliases", "verified", "install_remote_execution", "baseline", "last_commit", "archived"}
QUEUE_FIELDS = {"id", "repo", "description", "found_at", "source", "suspected_clone"}
BENCH_FIELDS = {"id", "repo", "version", "license", "license_url", "notes"}
RESULT_FIELDS = {"id", "agent", "benchmark", "version", "model", "settings",
                 "score", "trials", "cost", "date", "log", "source"}


def canonical(rows):
    lines = [json.dumps(row, sort_keys=True, ensure_ascii=False, allow_nan=False,
                        separators=(",", ":")) for row in sorted(rows, key=lambda r: r["id"])]
    return "[\n" + ",\n".join(lines) + "\n]\n" if lines else "[]\n"


def read_rows(path):
    rows = json.loads(path.read_bytes().decode(), object_pairs_hook=unique_object)
    if not isinstance(rows, list) or any(not isinstance(r, dict) or
            not isinstance(r.get("id"), str) or not r["id"] for r in rows):
        raise ValueError(f"{path}: expected records with IDs")
    if len({r["id"] for r in rows}) != len(rows):
        raise ValueError(f"{path}: duplicate id")
    return rows


def check(ok, row):
    if not ok:
        raise ValueError(f"Invalid record: {row.get('id')}")


def iso_day(value):
    return date.fromisoformat(value).isoformat() == value


def repository(key):
    return isinstance(key, str) and REPOSITORY.fullmatch(key) and key.split("/")[1].strip(".")


def validate_aux(tables, identities):
    ids = {r["id"] for r in tables["agents"]}
    for r in tables["queue"]:
        check(r.keys() == QUEUE_FIELDS and repository(r["repo"]) and
              r["repo"].lower() == r["id"] and r["id"] not in identities and
              isinstance(r["description"], str) and r["source"].startswith("https://")
              and iso_day(r["found_at"]) and type(r["suspected_clone"]) is bool, r)
    versions = {}
    for r in tables["benchmarks"]:
        check(r.keys() == BENCH_FIELDS and repository(r["repo"]) and
              all(isinstance(v, str) and v.strip() for v in r.values()) and
              re.fullmatch("[a-z0-9-]+", r["id"]) and
              re.fullmatch("[0-9a-f]{40}|[0-9a-f]{64}", r["version"]) and
              (r["license_url"] == "unknown" or r["license_url"].startswith("https://")), r)
        versions[r["id"]] = r["version"]
    for r in tables["results"]:
        check(r.keys() == RESULT_FIELDS and r["agent"] in ids and
              r["benchmark"] in versions and r["version"] == versions[r["benchmark"]] and
              r["source"] in ("run by OPAC", "published by authors") and
              iso_day(r["date"]) and r["log"].startswith("https://") and
              isinstance(r["model"], str) and r["model"].strip() and
              isinstance(r["settings"], dict) and r["settings"] and
              type(r["trials"]) is int and r["trials"] > 0 and
              all(type(r[k]) in (int, float) and math.isfinite(r[k])
                  for k in ("cost", "score")) and r["cost"] >= 0, r)


def export(rows):
    output = io.StringIO(newline="")
    writer = csv.DictWriter(output, fieldnames=CSV_FIELDS, extrasaction="ignore")
    writer.writeheader()
    for r in sorted(rows, key=lambda r: (r["baseline"] is None,
                                        (r["baseline"] or {}).get("position"), r["id"])):
        writer.writerow({**r, **(r["baseline"] or {})})
    return output.getvalue().encode()


def build(data=DATA, *, write=False):
    tables = {name: read_rows(data / f"{name}.json") for name in FILES}
    agents = tables["agents"]
    reviews = {r["id"]: {k: v for k, v in r.items() if k != "id"}
               for r in tables["reviews"]}
    identities = set()
    positions = []
    csv_reviews = {}
    exported_names = {r["id"]: (r["baseline"] or r)["repo"] for r in agents}
    for r in agents:
        key = r["id"]
        if write:
            r.setdefault("install_remote_execution", False)
        check(r.keys() == AGENT_FIELDS and repository(key) and key == key.lower() and
              repository(r["repo"]) and isinstance(r["aliases"], list) and
              r["aliases"] == sorted(set(r["aliases"])) and
              r["repo"].lower() in [key, *r["aliases"]], r)
        for name in [key, *r["aliases"]]:
            check(repository(name) and name == name.lower() and name not in identities, r)
            identities.add(name)
        check(r["category"] in CATEGORIES and type(r["stars"]) is int and r["stars"] >= 0
              and all(isinstance(r[k], str) for k in CSV_FIELDS if k != "stars")
              and (type(r["archived"]) is bool or r["archived"] == "unknown")
              and (r["last_commit"] == "unknown" or iso_day(r["last_commit"])), r)
        base = r["baseline"]
        if base is not None:
            check(base.keys() == {"position", "repo", "stars", "last_push", "live_90d"}
                  and type(base["position"]) is int and base["repo"].lower() == key
                  and type(base["stars"]) is int and base["stars"] >= 0, r)
            positions.append(base["position"])
        review = reviews.pop(key, None)
        if review is not None:
            validate(key, review)
            target = review["rebrand_of"]
            if target != "unknown":
                check(target in exported_names and target != key, r)
                review = dict(review, rebrand_of=exported_names[target])
            csv_reviews[exported_names[key]] = review
        r.update(verified=review is not None, **{k: (review or DEFAULTS)[k] for k in DEFAULTS})
        r["install_remote_execution"] = remote_execution(r["install_command"])
    if not agents or reviews or sorted(positions) != list(range(len(positions))):
        raise ValueError("Empty census, unmatched reviews or broken baseline order")
    validate_aux(tables, identities)
    outputs = {data / f"{name}.json": canonical(rows).encode() for name, rows in tables.items()}
    outputs[data / "agents.csv"] = export(agents)
    for path, content in outputs.items():
        if write:
            path.write_bytes(content)
        elif not path.exists() or path.read_bytes() != content:
            raise ValueError(f"Stale or noncanonical {path.name}. Run python3 scripts/build_agents.py")
    audit_export(data, csv_reviews)
    return agents


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail if output differs")
    build(write=not parser.parse_args().check)
