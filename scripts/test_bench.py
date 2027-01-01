"""Synthetic records only. No published tasks, agents, services or models."""
import json
import unittest
from bench import adapters
from bench.coverage import ROOT, coverage


class AdapterTests(unittest.TestCase):
    def test_inventory_has_exactly_one_reason_per_qualifier(self):
        self.assertEqual((ROOT / "bench/coverage.md").read_text(), coverage())
        agents = json.loads((ROOT / "data/agents.json").read_bytes())
        eligible = {a["id"] for a in agents if a["qualifies"] == "yes" and a["headless"] == "yes"}
        self.assertLessEqual(set(adapters.CLI), eligible)
        for native in adapters.NATIVE.values():
            self.assertLessEqual(set(native), eligible)

    def test_claw_input_is_inert(self):
        record = dict(task_id="fixture", environment={}, prompt=dict(text="literal $(example)"),
                      services=[dict(name="calendar", command="ignored")], reference_solution="private")
        task = adapters.claw_eval(record)
        for agent in adapters.CLI:
            plan = adapters.binding(agent, task)
            self.assertEqual(plan["argv"][-1], "literal $(example)")
            self.assertEqual(plan["mock_services"], ["calendar"])
            self.assertNotIn("private", str(plan))
            self.assertNotIn("ignored", str(plan))
        with self.assertRaises(ValueError):
            adapters.claw_eval(dict(record, services=[dict(name="web_real")]))
        with self.assertRaises(ValueError):
            adapters.binding("hkuds/nanobot", adapters.claw_eval(dict(record, prompt=dict(text="--help"))))

    def test_wild_live_block_and_native_round_order(self):
        wild = adapters.wildclawbench(dict(task_id="x", prompt="hello", timeout_seconds=10))
        with self.assertRaises(ValueError):
            adapters.binding("openclaw/openclaw", wild)
        tasks = adapters.harness_bench("x", {"prompt_files": ["a", "b"]}, ["one", "two"])
        self.assertEqual([adapters.binding("hkuds/nanobot", t)["prompt"] for t in tasks],
                         ["one", "two"])
        with self.assertRaises(ValueError):
            adapters.harness_bench("267-test", {}, ["text"])
        with self.assertRaises(ValueError):
            adapters.harness_bench("test", {}, [])

    def test_grades_are_never_invented(self):
        for suite, record, score in [
            ("claw-eval", dict(type="grading_result", task_score=0), 0),
            ("wildclawbench", dict(scores={"overall_score": 0.5, "other": 1}), 0.5),
            ("wildclawbench", dict(scores={"x": 0.2, "y": 0.6}), 0.4),
            ("harness-bench", dict(status="completed", outcome_score=0.1), 0.1)
        ]:
            test = dict(record, task_id="x")
            self.assertEqual(adapters.grade(suite, "x", test), score)
            with self.assertRaises(ValueError):
                adapters.grade(suite, "x", dict(test, error="failed"))
        for record in [dict(status="skipped"), dict(status="completed", outcome_score=True),
                       dict(status="completed", outcome_score=float("nan")),
                       dict(status="completed", outcome_score=1, trace_complete_expected=True)]:
            with self.assertRaises(ValueError):
                adapters.grade("harness-bench", "x", dict(record, task_id="x"))
