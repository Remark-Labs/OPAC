# Search inputs

Use each literal phrase in `phrases.txt` in the GitHub repository search templates below. Substitute UTC days for START and END. Repeat both with `topic:TAG` in place of the quoted phrase and field qualifier for every distinct listed repository topic from GitHub repositoryTopics, paginating beyond 100. Save the exact topic inventory and progress in the discovery log. A combined OR query is valid only if it gives the same coverage.

```
"PHRASE" in:name,description created:START..END
"PHRASE" in:name,description created:<START pushed:START..END
```

The second query deliberately includes older projects returning to activity because a push alone cannot date their first active commit. Paginate every result set, split capped windows and include boundary days. Record incomplete windows. Read the pinned Markdown of each repo in `lists.txt` as text, including linked list sections in the same repository. Extract GitHub owner/repo links, excluding the list itself, non-repository paths, badges and infrastructure links. For an incremental pass diff against the last recorded list revision. Keep the first source URL.
