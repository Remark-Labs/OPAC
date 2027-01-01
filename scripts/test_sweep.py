import unittest

from sweep.match import enqueue, matches_topic, refresh


class SweepTests(unittest.TestCase):
    def setUp(self):
        self.row = dict(id="a/old", aliases=["a/new"], repo="A/New", description="same",
                        stars=2, archived=False, last_push="2026-12-31",
                        last_commit="unknown", live_90d="no")

    def test_no_rejudging_or_duplicate_paths(self):
        def find(name, text):
            return dict(nameWithOwner=name, description=text, kind="list", source="https://example.org")
        rows, counts = enqueue([self.row], [], [
            find("A/OLD", ""), find("a/new", ""), find("B/M", "same"),
            find("b/m", "changed"), find("c/r", None), find("d/r", ""),
            find("x/y", "group"), find("y/x", "group")], "2027-01-01")
        self.assertEqual(counts, {"list": 5})
        self.assertEqual([r["id"] for r in rows if r["suspected_clone"]], ["b/m", "x/y", "y/x"])
        again, counts = enqueue([self.row], rows, [find("B/M", "new")], "2027-01-02")
        self.assertEqual(again, rows)
        self.assertFalse(counts)

    def test_refresh_inclusive_and_transfer(self):
        info = dict(nameWithOwner="A/New", stargazerCount=0, isArchived=True,
                    pushedAt="2027-01-01T00:00:00Z", commit="2026-10-03T10:00:00Z")
        refresh([self.row], {"a/old": info}, "2027-01-01")
        self.assertEqual(self.row["live_90d"], "yes")
        self.assertEqual(self.row["stars"], 0)
        self.assertTrue(self.row["archived"])
        info["nameWithOwner"] = "B/New"
        with self.assertRaises(ValueError):
            refresh([self.row], {"a/old": info}, "2027-01-01")

    def test_topics_need_both_inventory_and_signal(self):
        self.assertTrue(matches_topic("a/b", "个人助手", ["python"], {"python"}))
        self.assertTrue(matches_topic("a/b", None, ["personal-ai-agent"], {"personal-ai-agent"}))
        self.assertFalse(matches_topic("a/b", "Calculator", ["python"], {"python"}))
        self.assertFalse(matches_topic("a/b", "Personal agent", ["rust"], {"python"}))


class SearchTests(unittest.TestCase):
    def test_splits_and_paginates(self):
        from sweep import search
        from unittest.mock import patch

        def page(count, cursor=None):
            return dict(repositoryCount=count, nodes=[{}],
                        pageInfo=dict(endCursor=cursor, hasNextPage=bool(cursor)))

        with patch.object(search, "fetch", side_effect=[
                page(1000), page(2, "next"), page(2), page(1)]) as fetch:
            rows = search.scan(None, "topics:>0 created", 0, 3)
        self.assertEqual([r["fetched"] for r in rows], [2, 1])
        self.assertIn("00:00:01Z", rows[0]["query"])
        self.assertIn("00:00:02Z", rows[1]["query"])
        self.assertEqual(fetch.call_args_list[2].args[-1], "next")

    def test_topic_windows_cover_boundary_seconds(self):
        from sweep.search import windows

        parts = [(lo, hi) for term, lo, hi in windows(0, 420)
                 if term.startswith("topics:") and term.endswith("pushed")]
        self.assertEqual(parts, [(0, 209), (210, 419), (420, 420)])


class MetadataTests(unittest.TestCase):
    def test_fetches_more_branches_until_today(self):
        from sweep import metadata
        from unittest.mock import patch

        def node(day):
            return {"target": {"committedDate": day + "T00:00:00Z"}}

        def page(day):
            return {"nodes": [node(day)], "pageInfo": {"hasNextPage": True, "endCursor": "next"}}

        record = dict(defaultBranchRef=node("2026-10-01"), refs=page("2026-10-02"),
                      repositoryTopics=dict(nodes=[], totalCount=0))
        with patch.object(metadata, "graphql", return_value={
                "repository": {"refs": page("2027-01-01")}}) as fetch:
            result = metadata.summarize({"repo": "a/b"}, record, "2027-01-01")
            fetch.assert_called_once()
        self.assertEqual(result["commit"], "2027-01-01T00:00:00Z")


class ListTests(unittest.TestCase):
    def test_excludes_meta_and_normalizes_paths(self):
        from sweep.lists import links
        text = """
        https://github.com/org/List
        https://github.com/sindresorhus/awesome
        https://github.com/topics/ai
        [Project](https://github.com/Someone/Project.git)
        https://github.com/Someone/Other/blob/main/README.md
        """
        self.assertEqual(list(links(text, "org/list")), ["someone/project", "someone/other"])
