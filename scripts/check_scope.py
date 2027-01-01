"""Check both sides of renames and continuity of previously published IDs."""
import json
import subprocess
import sys
from pathlib import Path

OPS = ("data/", "scripts/", "docs/", "jobs/", "bench/", "setups/", ".github/")


def check_paths(branch, paths):
    allowed = ("site/",) if branch.startswith("site/") else OPS if branch.startswith("data/") else ()
    for path in paths:
        if not path.startswith(allowed):
            raise ValueError(f"{branch} does not own {path}")


def check_ids(old, new):
    by_id = {r.get("id", r["repo"].lower()): r for r in new}
    for row in old:
        key = row.get("id", row["repo"].lower())
        if key not in by_id or not set(row.get("aliases", [])).issubset(by_id[key].get("aliases", [])):
            raise ValueError(f"Missing permanent ID or alias for {key}")
        if "baseline" in row and row["baseline"] != by_id[key].get("baseline"):
            raise ValueError(f"Changed historical baseline for {key}")


if __name__ == "__main__":
    base, branch = sys.argv[1:]
    names = subprocess.check_output(["git", "diff", "--no-renames", "--name-only", "-z",
                                     base, "HEAD"]).decode().split("\0")
    check_paths(branch, filter(None, names))
    check_ids(json.loads(subprocess.check_output(["git", "show", base + ":data/agents.json"])),
              json.loads(Path("data/agents.json").read_bytes()))
