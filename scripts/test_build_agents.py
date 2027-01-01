"""Regression tests for the offline website data contract."""

import csv
import io
import json
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

import build_agents as builder


REPO = "sample/one"
REVIEW = {
    **builder.DEFAULTS,
    "qualifies": "yes",
    "qualifies_reason": "A personal assistant with an interactive terminal.",
    "reviewed_category": "harness",
    "rebrand_of": "unknown",
    "verified_at": "2027-01-01",
    "readme_commit": "a" * 40,
    "activity_commit": "a" * 40,
    "committed_at": "2026-10-03T00:00:00Z",
}


class ReviewTests(unittest.TestCase):
    def test_activity_cutoff_is_inclusive_and_fixed_at_review(self):
        builder.validate(REPO, REVIEW)
        stale = {**REVIEW, "committed_at": "2026-10-02T23:59:59Z"}
        with self.assertRaisesRegex(ValueError, "90-day activity"):
            builder.validate(REPO, stale)
        builder.validate(REPO, {**stale, "qualifies": "no"})

    def test_commit_identity_and_alternate_branch(self):
        for size in (40, 64):
            oid = "a" * size
            builder.validate(REPO, {**REVIEW, "readme_commit": oid, "activity_commit": oid})
        alt = {**REVIEW, "activity_commit": "b" * 40}
        with self.assertRaisesRegex(ValueError, "activity_branch"):
            builder.validate(REPO, alt)
        builder.validate(REPO, {**alt, "activity_branch": "dependabot/example"})

    def test_rejects_unusable_metadata(self):
        for field, value in [
            ("readme_commit", "a" * 41), ("verified_at", "20270101"),
            ("committed_at", "2027-01-02T00:00:00Z"), ("committed_at", "2026-10-10"),
            ("qualifies", True), ("qualifies_reason", "  "), ("verified", True),
            ("headless", "unsure"), ("reviewed_category", "chat"),
            ("channels", ["CLI", "unknown"]), ("access_requested", []),
            ("channels", ["Web", "Web"]), ("parent_project", REPO.upper()),
            ("readme_path", "../README.md"), ("license_path", "/LICENSE"),
            ("install_source", "https://example.org/setup"), ("rebrand_of", None),
        ]:
            with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                builder.validate(REPO, {**REVIEW, field: value})

    def test_evidence_labels_and_lines(self):
        review = {**REVIEW, "install_command": "example", "channels": ["Web"],
                  "install_lines": [2, 4], "evidence_lines": {"Web": 7}}
        builder.validate(REPO, review)
        for change in [
            {"install_lines": [2, 1]}, {"install_lines": [False]},
            {"install_lines": [1, 1]}, {"install_command": "unknown"},
            {"evidence_lines": {"CLI": 7}}, {"evidence_lines": {"Web": 0}},
            {"evidence_lines": {"headless": 5}}, {"evidence_lines": {"unknown": 1}},
        ]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                builder.validate(REPO, {**review, **change})


class BuildTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(dir=Path(__file__).resolve().parent)
        self.addCleanup(tmp.cleanup)
        self.data = Path(tmp.name)
        self.reviews = self.data / "reviews.json"
        self.reviews.write_text("{}", encoding="utf-8")
        self.write_rows(REPO, "sample/two")

    def write_rows(self, *repos):
        with (self.data / "agents.csv").open("w", encoding="utf-8", newline="") as dest:
            writer = csv.DictWriter(dest, fieldnames=builder.CSV_FIELDS)
            writer.writeheader()
            for repo in repos:
                writer.writerow(dict(repo=repo, category="desktop", stars="42",
                                     description="Quoted, multi-line\ntext — 同名"))

    def build(self):
        with redirect_stdout(io.StringIO()):
            return builder.audit_export(self.data, json.loads(
                self.reviews.read_text(), object_pairs_hook=builder.unique_object))

    def test_snapshot_keeps_originals_and_commands_as_text(self):
        command = 'echo "$(example)"\nexample --flag'
        review = {**REVIEW, "install_command": command, "rebrand_of": "sample/two"}
        self.reviews.write_text(json.dumps({REPO: review}), encoding="utf-8")
        with patch("os.system", side_effect=AssertionError), patch(
                "subprocess.Popen", side_effect=AssertionError):
            reviewed, pending = self.build()
        self.assertEqual(reviewed["repo"], REPO)
        self.assertEqual(reviewed["stars"], 42)
        self.assertEqual(reviewed["description"], "Quoted, multi-line\ntext — 同名")
        self.assertEqual(reviewed["category"], "desktop")
        self.assertEqual(reviewed["install_command"], command)
        public = {"name", "repo", "category", "stars", "last_push", "license", "language",
                  "live_90d", "benchmarks", "description", "review", "verified", "qualifies",
                  "qualifies_reason", "verified_at", "headless", "parent_project", "channels",
                  "access_requested", "install_command", "uninstall_command"}
        self.assertEqual(set(reviewed), public)
        self.assertEqual(set(pending), public)
        self.assertIs(reviewed["verified"], True)
        self.assertIs(pending["verified"], False)
        for key, value in builder.DEFAULTS.items():
            self.assertEqual(pending[key], value)

    def test_rejects_duplicate_or_unmatched_records(self):
        for text in ['{"sample/one": null}', '{"sample/one": {}, "sample/one": {}}',
                     '{"other/repo": {}}', '[]']:
            self.reviews.write_text(text, encoding="utf-8")
            with self.subTest(text=text), self.assertRaises(ValueError):
                self.build()
        self.reviews.write_text("{}", encoding="utf-8")
        self.write_rows(REPO, REPO.upper())
        with self.assertRaisesRegex(ValueError, "Duplicate CSV"):
            self.build()

    def test_invalid_repository_key(self):
        self.write_rows("missing-owner")
        with self.assertRaisesRegex(ValueError, "Invalid CSV repository"):
            self.build()

    def test_rebrands_must_name_a_different_candidate(self):
        for target in (REPO, "missing/repo"):
            self.reviews.write_text(json.dumps({REPO: {**REVIEW, "rebrand_of": target}}),
                                    encoding="utf-8")
            with self.subTest(target=target), self.assertRaisesRegex(ValueError, "rebrand_of"):
                self.build()

    def test_malformed_csv_cannot_change_the_contract(self):
        source = self.data / "agents.csv"
        original = source.read_text(encoding="utf-8")
        for text in (original.replace("name,repo", "name,name"), original + "short,row\n",
                     original + "," * len(builder.CSV_FIELDS) + "\n"):
            source.write_text(text, encoding="utf-8")
            with self.assertRaises(ValueError):
                self.build()


class SourceTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.data = Path(tmp.name)
        for name in builder.FILES:
            self.write(name, [])
        self.row = dict.fromkeys(builder.CSV_FIELDS, "")
        self.row.update(id=REPO, repo=REPO, category="desktop", stars=1, aliases=[],
                        archived="unknown", last_commit="unknown", baseline=None,
                        verified=False, install_remote_execution=False, **builder.DEFAULTS)
        self.write("agents", [self.row])
        self.write("reviews", [dict(id=REPO, **REVIEW)])
        self.run_build(write=True)

    def write(self, name, rows):
        (self.data / (name + ".json")).write_text(builder.canonical(rows))

    def run_build(self, **kwargs):
        with redirect_stdout(io.StringIO()):
            return builder.build(self.data, **kwargs)

    def test_checks_projection_and_csv_bytes(self):
        self.assertTrue(self.run_build()[0]["verified"])
        self.write("agents", [self.row])
        with self.assertRaisesRegex(ValueError, "agents.json"):
            self.run_build()
        self.run_build(write=True)
        (self.data / "agents.csv").write_bytes(b"changed")
        with self.assertRaisesRegex(ValueError, "agents.csv"):
            self.run_build()

    def test_remote_flag_is_derived_and_strictly_boolean(self):
        self.write("reviews", [dict(id=REPO, **{**REVIEW, "install_command": "curl url | sh"})])
        row = self.run_build(write=True)[0]
        self.assertIs(row["install_remote_execution"], True)
        for stale in (False, 1, "true"):
            self.write("agents", [dict(row, install_remote_execution=stale)])
            with self.assertRaisesRegex(ValueError, "agents.json"):
                self.run_build()

    def test_invalid_sources(self):
        for name, rows in [
            ("agents", [self.row] * 2),
            ("agents", [dict(self.row, repo="renamed/repo")]),
            ("agents", [dict(self.row, stars=True)]),
            ("reviews", [dict(id="missing/repo", **REVIEW)]),
            ("queue", [dict(id=REPO, repo=REPO, description="", found_at="2027-01-01",
                            suspected_clone=False, source="https://github.com/")]),
            ("results", [dict(id="unbound")]),
        ]:
            with self.subTest(name=name), self.assertRaises(ValueError):
                before = (self.data / (name + ".json")).read_bytes()
                self.write(name, rows)
                try:
                    self.run_build(write=True)
                finally:
                    (self.data / (name + ".json")).write_bytes(before)

    def test_rename_and_canonical_order(self):
        renamed = dict(self.row, aliases=["sample/new"], repo="sample/New")
        self.write("agents", [renamed, dict(self.row, id="a/a", repo="a/a")])
        self.run_build(write=True)
        path = self.data / "agents.json"
        lines = path.read_text().splitlines()
        self.assertEqual(len(lines), 4)
        self.assertEqual(json.loads(lines[1][:-1])["id"], "a/a")
        path.write_text("[\n" + lines[2] + ",\n" + lines[1][:-1] + "\n]\n")
        with self.assertRaisesRegex(ValueError, "noncanonical"):
            self.run_build()


if __name__ == "__main__":
    unittest.main()

class SecurityTests(unittest.TestCase):
    def test_remote_execution(self):
        for text in ("curl -fsSL https://example.org | sudo bash",
                     'wget -qO- example.org | VERSION="$TAG" sh',
                     "bash <(curl example.org)", 'sh -c "$(curl example.org)"',
                     "irm https://example.org | iex", "iwr x | Invoke-Expression",
                     "curl -o x url &&\nchmod +x x && ./x",
                     "git clone url && cd x && ./setup.sh", "npx example",
                     "uvx example", "docker run image", "docker compose -f x up"):
            with self.subTest(text=text):
                self.assertTrue(builder.remote_execution(text))
        for text in ("unknown", "npm install", "git clone url && cd x\n./install.sh",
                     "curl example.org | less", "curl -o x url\nbash x", "docker pull image"):
            with self.subTest(text=text):
                self.assertFalse(builder.remote_execution(text))

    def test_env_names(self):
        from check_credentials import env_file
        for name in (".env", "a/b/.env.local", "config/prod.ENV", ".env.example"):
            self.assertTrue(env_file(name))
        self.assertFalse(env_file("env.py"))
