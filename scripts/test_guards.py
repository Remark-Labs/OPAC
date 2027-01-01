import json
import tempfile
import unittest
from pathlib import Path

from check_scope import check_ids, check_paths
from check_setups import check


class GuardTests(unittest.TestCase):
    def test_scope(self):
        check_paths("site/example", ["site/index.html"])
        check_paths("data/example", ["docs/jobs/merge.md", ".github/workflows/census.yml"])
        for branch in ("site/example", "data/example", "other"):
            with self.assertRaises(ValueError):
                check_paths(branch, ["site/file", "scripts/file"])

    def test_permanent_identity(self):
        old = [{"repo": "Old/One", "id": "old/one", "aliases": ["new/one"]}]
        check_ids(old, [dict(old[0], repo="New/One")])
        for rows in ([], [dict(old[0], aliases=[])], [dict(old[0], id="new/one")]):
            with self.assertRaises(ValueError):
                check_ids(old, rows)

    def test_tested_claim_needs_matching_records(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "data").mkdir()
            (root / "data/agents.json").write_text(json.dumps([{"repo": "a/b"}]))
            page = root / "site/dist/agents/a/b/index.html"
            page.parent.mkdir(parents=True)
            page.write_text('<span class="badge Tested">Tested</span>')
            with self.assertRaises(ValueError):
                check(root)
            (root / "setups").mkdir()
            (root / "setups/a__b.md").write_text("**Status: TESTED**")
            check(root)
            (root / "setups/INDEX.csv").write_text("repo,status\na/b,UNTESTED\n")
            with self.assertRaises(ValueError):
                check(root)
