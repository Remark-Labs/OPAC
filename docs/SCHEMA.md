# OPAC data contract

The sources are [agents.json](../data/agents.json) for identity and metadata and [reviews.json](../data/reviews.json) for review evidence. All five JSON files are UTF-8 arrays, ascending by unique string `id`. Use one compact object per line, keys sorted lexically at every depth, LF endings and a final newline. Empty arrays are `[]`. Use the builder for exact formatting.

An agent's permanent `id` is its first lowercase GitHub owner/repo. Keep `repo` as the current case-preserving path. On a confirmed rename retain the ID and add the new lowercase path to sorted `aliases`, retaining all intervening paths. IDs and aliases are globally unique. Never recycle a path. Use ID for joins, including `rebrand_of`. A `parent_project` can be an external repository. Never key by display name.

The site reads the agent array directly. The builder projects review fields into it from the corresponding review, or supplies the unverified defaults below. Edit the review source and regenerate. Every agent also has `last_commit` (UTC YYYY-MM-DD or `unknown`), `archived` (boolean or `unknown`) and `baseline`. For the original 860, baseline stores zero-based CSV position and original repo, stars, last_push and live_90d. For later rows use null. Refresh current metadata without overwriting baseline values or original judgments.

## Original fields

These are the export columns in header order. Keep empty strings. Reviewed categories are separate.

| Key | JSON type | Meaning |
| --- | --- | --- |
| `name` | string | Original display name |
| `repo` | string | GitHub owner/repository |
| `category` | string | Original [category](INCLUSION.md#categories) |
| `stars` | integer | GitHub stars at last refresh |
| `last_push` | string | GitHub push date, YYYY-MM-DD |
| `license` | string | Original license label, including unresolved `CHECK` |
| `language` | string | Primary repository language |
| `live_90d` | string | Activity flag, e.g. `yes` |
| `benchmarks` | string | Original semicolon-separated labels or empty string |
| `description` | string | Original GitHub description |
| `review` | string | Original screening round |

## Review fields

| Key | JSON type | Meaning |
| --- | --- | --- |
| `verified` | boolean | A reviewer read the README and assessed the entry. This includes rejected and inconclusive reviews. It does not mean that commands were run. |
| `qualifies` | string | `yes`, `no` or `unsure` under the [inclusion rules](INCLUSION.md) |
| `qualifies_reason` | string | Evidence supporting the decision or the outstanding question |
| `install_command` | string | One documented installation route, with LF between commands if needed |
| `install_remote_execution` | boolean | Derived on agents only. True when a command fetches and executes code in one step, including shell pipelines, chained retrieval and execution, package runners and container launches. False for unknown commands, ordinary package installs or separate download and execution steps. False does not establish safety. |
| `uninstall_command` | string | Documented removal command. Never infer it from an installer. |
| `channels` | string array | Documented user interfaces and messaging services, e.g. `["CLI", "Telegram"]` |
| `access_requested` | string array | Documented credentials, permissions and resources, including optional access where identified |
| `headless` | string | `yes` for documented operation without a graphical session, `no` for a required graphical session, otherwise `unknown` |
| `parent_project` | string | Documented upstream project as owner/repository. A dependency alone does not establish parentage. |
| `verified_at` | string | UTC review date YYYY-MM-DD |

For unreviewed rows, set `verified` to `false` and `qualifies` to `unsure`. Use the literal string `"unknown"` for every unconfirmed review value, including missing commands and dates. Use `["unknown"]` for an unconfirmed array. A populated array lists confirmed examples and need not be exhaustive.

For confirmed listings, filter on `verified === true && qualifies === "yes"`. Keep unreviewed entries distinct from reviewed entries with unresolved questions. Render all upstream text as plain text. Hide copy controls for unknown commands. Never execute commands from the dataset.

## Rebuilding and auditing

Run `python3 scripts/build_agents.py` to format sources, sync the site projection and regenerate [agents.csv](../data/agents.csv). The CSV is a generated historical export with the original header, CRLF and original baseline order and values, followed by subsequent candidates in ID order. Never edit it directly. The separate under-10-star CSV is a historical research backlog outside the live tables.

Run `python3 scripts/build_agents.py --check` and `python3 -m unittest discover -s scripts` before submitting. The check compares bytes, validates references and re-reads the export. Neither command executes recorded instructions.

Each review has an agent `id`, the nine review values above (omit the derived `verified` and `install_remote_execution`) and the following audit fields. Only add one after reading the README.

| Key | Meaning |
| --- | --- |
| `reviewed_category` | Best supported category or `unknown`. Count only a known category different from the original as a correction. |
| `rebrand_of` | Another census repository confirmed to be the same product under a different name, otherwise `unknown`. |
| `readme_commit` | Full Git commit ID for the README and license snapshot. Git IDs can contain 40 or 64 lowercase hexadecimal characters. |
| `activity_commit`, `committed_at` | Full commit ID and UTC timestamp in `YYYY-MM-DDTHH:MM:SSZ` format for the activity check. |
| `activity_branch` | Branch name required when the activity commit differs from the source revision. |
| `readme_path` | Optional repository-relative README path. Defaults to `README.md`. |
| `license_path` | Optional repository-relative path to license text read at the snapshot. |
| `install_source` | Optional path to installation documentation at the same revision when the command comes from outside the reviewed README. |
| `install_lines` | Optional ordered list of one-based source line numbers for the installation excerpt. Markdown wrappers, comments and blank lines may be omitted. |
| `evidence_lines` | Optional object mapping a channel, access label or `headless` to a one-based README line containing supporting evidence. Coverage is partial. |
| `evidence_notes` | Optional context about licensing, earlier names or setup prerequisites. |

For source inspection, open `https://github.com/{repo}/blob/{readme_commit}/README.md` or substitute the recorded README, license or installation path. Append `#L{number}` to inspect a cited line. For activity, open `https://github.com/{repo}/commit/{activity_commit}`. Review dates and decisions describe the recorded snapshot.


## Discovery and benchmark records

- [queue.json](../data/queue.json) holds unjudged repositories. Use lowercase `id`, case-preserving `repo`, verbatim `description` (empty if absent), first `source` HTTPS search or list URL, UTC discovery day `found_at`, and boolean `suspected_clone`. Flag all members of repeated nonempty description groups. Exclude known identities and aliases. Move a candidate into agents when processed. Preserve source provenance in the run log.
- [benchmarks.json](../data/benchmarks.json) catalogs published suites. Use a lowercase kebab-case `id`, GitHub `repo`, full commit `version`, `license`, pinned `license_url` and `notes` on scope and restrictions. Use `unknown` for unresolved license evidence. Keep referenced versions immutable, adding a distinct ID for a later revision.
- [results.json](../data/results.json) contains completed measurements only. Use a unique stable run `id`, `agent` ID, `benchmark` ID, matching `version`, exact `model`, nonempty `settings` object, numeric `score` in the suite's native scale, positive integer `trials`, nonnegative USD `cost`, UTC `date`, HTTPS `log` and `source` equal to `run by OPAC` or `published by authors`. Report these populations separately. Never convert old free-text benchmark labels to scores. Keep skipped agents and failure reasons in bench/ and the job log, never as zero scores.
