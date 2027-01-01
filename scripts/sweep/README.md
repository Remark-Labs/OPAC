# Resuming a discovery sweep

Run from the repository root with existing GitHub CLI access. Use a fresh directory outside the checkout for each frozen UTC window. Keep it for retries. Never execute or import downloaded material. Each command below is OPAC code. Set START and END to UTC timestamps like `2027-01-01T00:00:00Z`, DAY to the observation date, CACHE to the directory and PREVIOUS to the preceding cache.

```sh
python3 scripts/sweep/metadata.py "$CACHE"
python3 scripts/sweep/search.py "$START" "$END" "$CACHE/search" > "$CACHE/manifest"
python3 scripts/sweep/lists.py "$CACHE" --previous "$PREVIOUS"
python3 scripts/sweep/prepare.py "$CACHE" "$START" "$DAY"
```

Omit `--previous` on the first run. If the prior cache is unavailable, fetch the four previous list READMEs at the revisions in the log for comparison or rescan and deduplicate. Review unavailable links, linked in-repository list sections and any change of README path. Check the manifest for capped or incomplete searches. Retry failed commands against the same cache after the GitHub quota resets. Do not advance a watermark past gaps. The prepare step writes proposed agents.json and queue.json in the cache. Inspect transfers and counts, copy those two files into data/, regenerate with `python3 scripts/build_agents.py` and follow jobs/discovery.md. Save the manifest and sorted topics with the run log.

## Saved searches

For each literal English and Chinese phrase in phrases.txt use the following templates.

```
"PHRASE" in:name,description created:START..END
"PHRASE" in:name,description created:<START pushed:START..END
topics:>0 created:START..END
topics:>0 created:<START pushed:START..END
```

The topic searches fetch all tagged repositories in the window, then intersect each topic set with the union of listed repositories' topics. This avoids thousands of overlapping queries. Apply the bilingual personal-agent expression in match.py to the path, description and tags for these two searches only. A shared language tag alone would otherwise collect unrelated projects. Phrase and list hits do not need a matching topic. Do not impose star, license, fork or eligibility filters.

For older projects with recent pushes check whether the default branch has any commit before START. A history with no such commit is a first-activity lead, subject to force pushes, imports and changes of default branch. Never infer eligibility from this signal. Split oversized windows by UTC second, walk every cursor and deduplicate by identity. Counts can drift during pagination as the search index changes. Overlap the boundary on the next run. Preserve pinned list links or the original GitHub search URL in the queue.
