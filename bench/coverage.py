"""Generate the full no-run inventory without fetching or executing anything."""
import json
from pathlib import Path
from bench.adapters import CLI, NATIVE

ROOT = Path(__file__).resolve().parents[1]


def coverage():
    reviews = {r["id"]: r for r in json.loads((ROOT / "data/reviews.json").read_bytes())}
    rows = []
    for a in json.loads((ROOT / "data/agents.json").read_bytes()):
        if not a["verified"] or a["qualifies"] != "yes":
            continue
        key = a["id"]
        review = reviews[key]
        routes = []
        if key in CLI:
            routes.append("Claw-Eval CLI")
        for suite, agents in NATIVE.items():
            if key in agents:
                routes.append(suite + " " + agents[key])
        if a["headless"] == "unknown":
            reason = "Screen-free operation unconfirmed"
        elif a["headless"] == "no":
            reason = "Requires a graphical session"
        elif not routes:
            reason = "No reviewed input binding"
        else:
            reason = "Binding untested, model and cap pending"
        path = review.get("readme_path", "README.md")
        line = review.get("evidence_lines", {}).get("headless")
        link = f"https://github.com/{a['repo']}/blob/{review['readme_commit']}/{path}"
        if line:
            link += f"#L{line}"
        rows.append(f"| [{key}]({link}) | {a['headless']} | {', '.join(routes) or '—'} | {reason} |")
    return "\n".join([
        "# Benchmark preparation inventory", "",
        "Every row is unrun. Follow the agent link to the pinned README. "
        "A binding describes an interface only. All trials also need an approved free model, "
        "a cap, rights clearance, mock isolation and a matching agent revision. "
        "WildClawBench execution remains blocked by its live services.", "",
        "| Agent | Headless | Candidate binding | Reason skipped |",
        "| --- | --- | --- | --- |", *rows, ""])


if __name__ == "__main__":
    (ROOT / "bench/coverage.md").write_text(coverage())
