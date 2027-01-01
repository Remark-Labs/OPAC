"""Merge completed GitHub search and list snapshots into a proposed census update."""
import argparse
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import subprocess
from urllib.parse import urlencode

from match import enqueue, matches_topic, refresh


def read(path):
    return json.loads(path.read_bytes())


def tags(record):
    found = record["repositoryTopics"]
    if len(found["nodes"]) != found["totalCount"]:
        raise ValueError(f"Incomplete topic list for {record['nameWithOwner']}")
    return {n["topic"]["name"] for n in found["nodes"]}


def search_matches(cache, inventory, known):
    matches = {}
    for path in sorted((cache / "search").glob("*.json")):
        page = read(path)
        query, data = page["query"], page["data"]
        # Ignore split parents. The search manifest contains their child windows.
        if data["repositoryCount"] > 900:
            continue
        topic = query.startswith("topics:")
        older = "pushed:" in query
        source = "https://github.com/search?" + urlencode(dict(q=query, type="repositories"))
        for row in data["nodes"]:
            if not row:
                raise ValueError(f"Inaccessible search node in {query}")
            key = row["nameWithOwner"].lower()
            if key in known:
                continue
            if topic and not matches_topic(key, row["description"], tags(row), inventory):
                continue
            if key not in matches or not topic:
                matches[key] = dict(**row, source=source, older=older,
                                    kind="topic" if topic else "phrase")
    return matches


def first_active(cache, key, start):
    """Exclude previously active default branches. Absence is only a discovery signal."""
    directory = cache / "history"
    directory.mkdir(exist_ok=True)
    target = directory / key.replace("/", "__")
    if not target.exists():
        until = (start - timedelta(seconds=1)).strftime("%Y-%m-%dT%H:%M:%SZ")
        length = subprocess.check_output([
            "gh", "api", f"repos/{key}/commits?until={until}&per_page=1", "--jq", "length"
        ], timeout=60).decode().strip()
        if length not in ("0", "1"):
            raise ValueError(f"Cannot establish history for {key}")
        target.write_text(length)
    return target.read_text() == "0"


def prepare(cache, start, day):
    agents = read(Path("data/agents.json"))
    queue = read(Path("data/queue.json"))
    known = {key for r in agents for key in [r["id"], *r["aliases"]]} | {r["id"] for r in queue}
    metadata = {k: v for path in cache.glob("page*.json") for k, v in read(path).items()}
    changes = refresh(agents, metadata, day)
    inventory = {tag for item in metadata.values() for tag in tags(item)}
    matches = search_matches(cache, inventory, known)
    finds = [r for k, r in matches.items() if not r["older"] or first_active(cache, k, start)]
    older = sum(r["older"] for r in matches.values())
    print("Checked histories", older, "first activity candidates", sum(r["older"] for r in finds))
    finds.extend(dict(**r, kind="list") for r in read(cache / "curated.json").values())
    pending, sources = enqueue(agents, queue, finds, day)
    print("Metadata", changes, "topics", len(inventory), "new sources", sources)
    print("Suspected clones", sum(r["suspected_clone"] for r in pending))
    for name, rows in (("agents", agents), ("queue", pending)):
        (cache / (name + ".json")).write_text(json.dumps(rows, ensure_ascii=False))
    (cache / "topics.txt").write_text("".join(t + "\n" for t in sorted(inventory)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("start", help="UTC ISO timestamp used for search")
    parser.add_argument("day", help="UTC observation day")
    args = parser.parse_args()
    start = datetime.fromisoformat(args.start.replace("Z", "+00:00"))
    if start.tzinfo != timezone.utc:
        parser.error("start must use UTC")
    prepare(args.cache, start, args.day)
