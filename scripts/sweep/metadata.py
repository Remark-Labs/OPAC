"""Collect public metadata and newest branch-tip days using existing gh access."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import subprocess


def query(row, after=None):
    owner, name = row["repo"].split("/")
    cursor = ",after:" + json.dumps(after) if after else ""
    return f"""repository(owner:{json.dumps(owner)},name:{json.dumps(name)}) {{
      nameWithOwner stargazerCount isArchived pushedAt
      defaultBranchRef {{target {{... on Commit {{committedDate}}}}}}
      repositoryTopics(first:100) {{nodes {{topic {{name}}}} totalCount}}
      refs(refPrefix:"refs/heads/",first:100{cursor}) {{
        nodes {{target {{... on Commit {{committedDate}}}}}}
        pageInfo {{endCursor hasNextPage}}
      }}
    }}"""


def graphql(selection):
    query_text = "query {" + selection + "}"
    result = json.loads(subprocess.check_output(
        ["gh", "api", "graphql", "-f", "query=" + query_text], timeout=60))
    if result.get("errors"):
        raise ValueError(result["errors"])
    return result["data"]


def summarize(row, record, today):
    topics = record["repositoryTopics"]
    if len(topics["nodes"]) != topics["totalCount"]:
        raise ValueError(f"Incomplete topics for {row['id']}")
    refs = record.pop("refs")
    dates = [record.pop("defaultBranchRef")["target"]["committedDate"]]
    while True:
        dates.extend(node["target"]["committedDate"] for node in refs["nodes"])
        page = refs["pageInfo"]
        # UTC day precision. An observed tip today already reaches the upper bound.
        if any(t.startswith(today) for t in dates) or not page["hasNextPage"]:
            break
        refs = graphql(query(row, page["endCursor"]))["repository"]["refs"]
    record["commit"] = max(dates)
    return record


def collect(agents, cache, today):
    cache.mkdir(parents=True, exist_ok=True)
    for start in range(0, len(agents), 15):
        path = cache / f"page{start}.json"
        rows = agents[start:start + 15]
        if path.exists():
            if set(json.loads(path.read_bytes())) != {r["id"] for r in rows}:
                raise ValueError("Input changed, use a new cache directory")
            continue
        data = graphql(" ".join(f"r{i}:" + query(r) for i, r in enumerate(rows)))
        records = {r["id"]: summarize(r, data[f"r{i}"], today) for i, r in enumerate(rows)}
        path.write_text(json.dumps(records))
        print(path, len(records), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    args = parser.parse_args()
    collect(json.loads(Path("data/agents.json").read_bytes()), args.cache,
            datetime.now(timezone.utc).date().isoformat())
