"""Independently verify Tested badges in built pages against setup records."""
import csv
import json
import re
from pathlib import Path


def check(root):
    repos = {r["repo"].lower(): r["repo"] for r in json.loads((root / "data/agents.json").read_bytes())}
    folder = root / "setups"
    index = folder / "INDEX.csv"
    indexed = {}
    if index.exists():
        with index.open(encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                row = {k.strip().lower(): v for k, v in row.items()}
                key = (row.get("repo") or row["repository"]).lower()
                if key not in repos or key in indexed:
                    raise ValueError(f"Unknown or duplicate setup index entry {key}")
                indexed[key] = row["status"].strip().upper()
    cards = {}
    for path in folder.glob("*__*.[mM][dD]"):
        key = path.stem.replace("__", "/", 1).lower()
        if key not in repos or key in cards:
            raise ValueError(f"Unknown or duplicate setup card {key}")
        body = re.sub(r"[*_`#>]", "", path.read_text())
        matches = re.findall(r"^[- \t]*(?:setup )?(?:status\s*:\s*)?"
                             r"(TESTED|UNTESTED|NOT SCRIPTABLE|DOES NOT QUALIFY)"
                             r"(?=$|\s*[-–—:.(])", body, re.I | re.M)
        cards[key] = {m.upper() for m in matches}
    for key, repo in repos.items():
        page = (root / "site/dist/agents" / repo / "index.html").read_text()
        claims = 'class="badge Tested"' in page or "These steps ran in a clean container" in page
        if claims and ((key not in indexed and key not in cards) or
                       indexed.get(key, "TESTED") != "TESTED" or cards.get(key, {"TESTED"}) != {"TESTED"}):
            raise ValueError(f"Unsupported Tested claim for {repo}")
        if not claims and (key in cards or key in indexed) and "Unverified steps" not in page:
            raise ValueError(f"Missing setup warning for {repo}")


if __name__ == "__main__":
    check(Path.cwd())
