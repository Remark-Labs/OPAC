"""Read-only GitHub search with restartable UTC slices. No upstream code runs."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import subprocess

QUERY = """query($q:String!, $cursor:String) {
  search(type:REPOSITORY,query:$q,first:100,after:$cursor) {
    repositoryCount pageInfo { hasNextPage endCursor }
    nodes { ... on Repository {
      nameWithOwner description createdAt
      repositoryTopics(first:20) { nodes { topic { name } } totalCount }
    } }
  }
}"""


def utc(ts):
    return datetime.fromtimestamp(ts, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def timestamp(value):
    ts = int(datetime.fromisoformat(value.replace("Z", "+00:00")).timestamp())
    if utc(ts) != value:
        raise ValueError("Use UTC YYYY-MM-DDTHH:MM:SSZ")
    return ts


def windows(start, end):
    if start > end:
        raise ValueError("Inverted discovery window")
    phrases = Path(__file__).with_name("phrases.txt").read_text().splitlines()
    for phrase in phrases:
        term = f'"{phrase}" in:name,description'
        yield term + " created", start, end
        yield term + f" created:<{utc(start)} pushed", start, end
    # Intersect locally instead of requesting every overlapping topic separately.
    yield "topics:>0 created", start, end
    for lo in range(start, end + 1, 210):
        yield f"topics:>0 created:<{utc(start)} pushed", lo, min(end, lo + 209)


def fetch(cache, query, cursor):
    path = cache / (sha256((query + str(cursor)).encode()).hexdigest() + ".json")
    if path.exists():
        return json.loads(path.read_bytes())["data"]
    args = ["gh", "api", "graphql", "-f", "query=" + QUERY, "-f", "q=" + query]
    if cursor:
        args.extend(["-f", "cursor=" + cursor])
    result = json.loads(subprocess.check_output(args, timeout=60))
    if result.get("errors"):
        raise ValueError(result["errors"])
    page = result["data"]["search"]
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(dict(query=query, cursor=cursor, data=page)))
    tmp.replace(path)
    return page


def scan(cache, term, lo, hi):
    query = f"{term}:{utc(lo)}..{utc(hi)}"
    page = fetch(cache, query, None)
    count = page["repositoryCount"]
    if count > 900:
        if lo == hi:
            raise ValueError(f"Split by another qualifier: {query}")
        mid = (lo + hi) // 2
        return scan(cache, term, lo, mid) + scan(cache, term, mid + 1, hi)
    rows = pages = 0
    while True:
        rows += len(page["nodes"])
        pages += 1
        if not page["pageInfo"]["hasNextPage"]:
            break
        if pages >= 10:
            raise ValueError(f"Search cap reached: {query}")
        page = fetch(cache, query, page["pageInfo"]["endCursor"])
    return [dict(query=query, initial_count=count, fetched=rows, pages=pages)]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("start", type=timestamp)
    parser.add_argument("end", type=timestamp)
    parser.add_argument("cache", type=Path)
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(3) as pool:
        for slices in pool.map(lambda w: scan(args.cache, *w), windows(args.start, args.end)):
            for item in slices:
                print(json.dumps(item, ensure_ascii=False), flush=True)
