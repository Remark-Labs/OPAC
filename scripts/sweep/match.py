"""Pure discovery rules shared by snapshot generation and offline tests."""
from collections import Counter
from datetime import date, timedelta
import re

# Require agent-related text with broad shared tags such as python or linux.
# This is a search term only. Do not apply eligibility or quality judgments.
SIGNAL = re.compile(
    r"personal[-_ ]*(?:ai[-_ ]*)?(?:assistant|agent)|"
    r"(?:self[- ]hosted|desktop|voice|computer[- ]use|autonomous|virtual)"
    r"[- ](?:ai[- ]?)?(?:assistant|agent)|claw|ai[- ]teammate|jarvis|智能体|"
    r"个人助手|个人助理|第二大脑|电脑操作|AI\s*助手|second[- ]brain|ai[- ]assistant|computer[- ]use",
    re.I,
)


def matches_topic(name, description, topics, inventory):
    return bool(inventory.intersection(topics) and
                SIGNAL.search(" ".join([name, description or "", *sorted(topics)])))


def refresh(agents, metadata, day):
    """Require all branch tips, a verified path and all repositories before writing."""
    cutoff = date.fromisoformat(day) - timedelta(days=90)
    changes = Counter()
    for row in agents:
        m = metadata[row["id"]]
        repo = m["nameWithOwner"]
        if repo.lower() not in {row["id"], *row["aliases"]}:
            raise ValueError(f"Confirm transfer {row['id']} -> {repo} and record alias first")
        latest = date.fromisoformat(m["commit"][:10])
        updates = dict(stars=m["stargazerCount"], archived=m["isArchived"],
                       last_commit=latest.isoformat(), last_push=m["pushedAt"][:10],
                       live_90d="yes" if latest >= cutoff else "no")
        changes.update(k for k, v in updates.items() if row[k] != v)
        row.update(updates)
    return changes


def enqueue(agents, queue, finds, day):
    known = {name for row in agents for name in
             (row["id"], row["repo"].lower(), *row["aliases"])}
    pending = {r["id"]: r for r in queue}
    sources = Counter()
    for item in finds:
        repo = item["nameWithOwner"]
        key = repo.lower()
        if key in known or key in pending:
            continue
        pending[key] = dict(id=key, repo=repo, description=item["description"] or "",
                            source=item["source"], found_at=day, suspected_clone=False)
        sources[item["kind"]] += 1
    descriptions = Counter(r["description"] for r in [*agents, *pending.values()]
                           if r["description"].strip())
    for r in pending.values():
        r["suspected_clone"] = descriptions[r["description"]] > 1
    return sorted(pending.values(), key=lambda r: r["id"]), sources
