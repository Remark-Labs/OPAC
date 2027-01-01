"""Offline bindings for pinned benchmark records. No process, network or model access."""
from dataclasses import dataclass
from math import isfinite
from statistics import mean

# Each tuple is a fixed prefix and a one-based line in the pinned agent README.
CLI = {
    "axoncraft/yino": (("yino", "run"), 178),
    "carlos-edu2367/orin": (("orin", "code", "-p"), 223),
    "hkuds/nanobot": (("nanobot", "agent", "-m"), 137),
    "hkuds/openharness": (("oh", "-p"), 259),
    "nearai/ironclaw": (("ironclaw", "run", "--message"), 303),
    "netclaw-dev/netclaw": (("netclaw", "chat", "-p"), 252),
    "nullclaw/nullclaw": (("nullclaw", "agent", "-m"), 221),
    "razzant/ouroboros": (("ouroboros", "run", "--start"), 372),
    "sipeed/picoclaw": (("picoclaw", "agent", "-m"), 392),
    "triangllabs/otis": (("otis", "exec"), 175),
}
NATIVE = {
    "wildclawbench": {"openclaw/openclaw": "openclaw", "nousresearch/hermes-agent": "hermesagent"},
    "harness-bench": {"openclaw/openclaw": "openclaw", "nousresearch/hermes-agent": "hermes",
                      "hkuds/nanobot": "nanobot"},
}
MOCKS = frozenset("calendar config contacts crm documents finance gmail helpdesk inventory "
                  "kb notes rss scheduler todo web".split())


@dataclass(frozen=True)
class Task:
    suite: str
    task_id: str
    prompt: str
    timeout: int
    services: tuple = ()

    def __post_init__(self):
        if not all(isinstance(v, str) and v.strip() and "\0" not in v
                   for v in (self.task_id, self.prompt)):
            raise ValueError("Invalid task text or ID")
        if type(self.timeout) is not int or self.timeout <= 0:
            raise ValueError("Missing time limit")


def claw_eval(record):
    """Adapt a decoded TaskDefinition, excluding service commands and grader data."""
    names = tuple(s["name"] for s in record.get("services", []))
    if set(names) - MOCKS or record["prompt"].get("attachments"):
        raise ValueError("Service or attachment needs separate offline review")
    return Task("claw-eval", record["task_id"], record["prompt"]["text"],
                record["environment"].get("timeout_seconds", 300), names)


def wildclawbench(spec):
    """Read only the public fields from a serialized AgentTaskSpec."""
    return Task("wildclawbench", spec["task_id"], spec["prompt"], spec["timeout_seconds"])


def harness_bench(task_id, metadata, rendered_prompts):
    """Preserve native round order after the suite has rendered its public prompts."""
    files = metadata.get("prompt_files") or [metadata.get("prompt_file") or "prompt.txt"]
    if task_id.split("-")[0] == "267":
        raise ValueError("Restricted fixture scope")
    if not isinstance(rendered_prompts, list) or len(files) != len(rendered_prompts):
        raise ValueError("Missing or unexpected rounds")
    return [Task("harness-bench", task_id, text, metadata.get("timeout_sec", 600))
            for text in rendered_prompts]


def binding(agent, task):
    """Return inert input data, never a shell command or authorization to execute."""
    if task.suite == "wildclawbench":
        raise ValueError("Published live environment has no approved mock profile")
    if task.suite == "harness-bench":
        if agent not in NATIVE[task.suite]:
            raise ValueError("No native harness mapping")
        return {"harness": NATIVE[task.suite][agent], "prompt": task.prompt}
    if task.suite != "claw-eval" or agent not in CLI:
        raise ValueError("No single-turn binding")
    if task.prompt.lstrip().startswith("-"):
        raise ValueError("Possible option argument")
    return {"argv": [*CLI[agent][0], task.prompt], "mock_services": list(task.services)}


def grade(suite, task_id, result):
    """Decode a completed native trial. Never turn an error or absence into zero."""
    if not task_id or result["task_id"] != task_id or result.get("error"):
        raise ValueError("Wrong task or failed trial")
    if suite == "claw-eval" and result.get("type") == "grading_result":
        score = result["task_score"]
    elif suite == "wildclawbench":
        scores = result["scores"]
        values = [x for x in scores.values() if type(x) in (float, int)]
        if scores.get("error") or not values:
            raise ValueError("Grader failure")
        score = scores.get("overall_score", mean(values))
    elif suite == "harness-bench" and result.get("status") == "completed":
        if result.get("trace_complete_expected") and result.get("trace_complete") is not True:
            raise ValueError("Missing trace")
        score = result["outcome_score"]
    else:
        raise ValueError("Unsupported suite or incomplete grade")
    if type(score) not in (int, float) or not isfinite(score):
        raise ValueError("Invalid score")
    return score
