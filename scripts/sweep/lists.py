"""Read curated lists as pinned text, resolving redirects before deduplication."""
import argparse
import json
from pathlib import Path
import re
import subprocess

LINK = re.compile(r"https?://github\.com/([A-Za-z0-9-]+/[A-Za-z0-9_.-]+)", re.I)
RESERVED = {"topics", "users", "orgs", "features", "marketplace", "sponsors",
            "settings", "collections", "search", "apps"}
# List badges and cross-promotions outside the actual directories.
META = {"sindresorhus/awesome", "ishandutta2007/awesome-awesome-awesome",
        "ishandutta2007/awesoee-awesome-awesome", "e2b-dev/awesome-sdks-for-ai-agents",
        "kyrolabs/awesome-ade"}


def links(body, repo):
    for target in LINK.findall(body):
        key = target.removesuffix(".git").rstrip(".").lower()
        if (key == repo.lower() or key in META or key.split("/")[0] in RESERVED
                or not key.split("/")[1]):
            continue
        yield key


def snapshot(cache, repo):
    folder = cache / "lists" / repo.replace("/", "__")
    folder.mkdir(parents=True, exist_ok=True)
    pin, text = folder / "sha", folder / "readme"
    if not pin.exists():
        pin.write_text(subprocess.check_output([
            "gh", "api", f"repos/{repo}/commits/HEAD", "--jq", ".sha"
        ]).decode().strip())
    sha = pin.read_text()
    if not text.exists():
        text.write_bytes(subprocess.check_output([
            "gh", "api", f"repos/{repo}/readme?ref={sha}", "-H",
            "Accept: application/vnd.github.raw+json"
        ]))
    print(repo, sha)
    return f"https://github.com/{repo}/blob/{sha}/README.md", text.read_text()


def resolve(group):
    fields = []
    for i, key in enumerate(group):
        owner, name = key.split("/")
        fields.append(f'r{i}:repository(owner:"{owner}",name:"{name}"){{nameWithOwner description}}')
    result = subprocess.run(["gh", "api", "graphql", "-f", "query=query {" + " ".join(fields) + "}"],
                            capture_output=True, timeout=60)
    response = json.loads(result.stdout)
    if any(e.get("type") != "NOT_FOUND" for e in response.get("errors", [])):
        raise ValueError(response["errors"])
    for i, key in enumerate(group):
        record = response["data"][f"r{i}"]
        if record:
            yield key, record
        else:
            print("Unavailable", key)


def collect(cache, previous):
    sources = {}
    for repo in Path(__file__).with_name("lists.txt").read_text().splitlines():
        source, body = snapshot(cache, repo)
        old = set()
        if previous:
            path = previous / "lists" / repo.replace("/", "__") / "readme"
            if path.exists():
                old.update(links(path.read_text(), repo))
        for name in links(body, repo):
            if name not in old:
                sources.setdefault(name, source)
    found = {}
    for start in range(0, len(sources), 30):
        for key, item in resolve(list(sources)[start:start + 30]):
            found[key] = dict(**item, source=sources[key])
    (cache / "curated.json").write_text(json.dumps(found))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--previous", type=Path)
    args = parser.parse_args()
    collect(args.cache, args.previous)
