# Website data contract

Read `data/agents.json` as a UTF-8 JSON array. Each object represents one row of [agents.csv](../data/agents.csv), in CSV order. All keys are required. Use `repo` as the stable key within a snapshot. Compare it case-insensitively. Do not use the display name as a key.

## Original fields

Keep CSV values unchanged, including empty strings, except for the numeric conversion of stars. These are the original description-based judgments, even after review.

| Key | JSON type | Meaning |
| --- | --- | --- |
| `name` | string | Original display name |
| `repo` | string | GitHub owner/repository |
| `category` | string | Original [category](INCLUSION.md#categories) |
| `stars` | integer | GitHub stars at collection time |
| `last_push` | string | Original GitHub push date, YYYY-MM-DD |
| `license` | string | Original license label, including unresolved `CHECK` |
| `language` | string | Primary repository language |
| `live_90d` | string | Original activity flag, e.g. `yes` |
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
| `uninstall_command` | string | Documented removal command. Never infer it from an installer. |
| `channels` | string array | Documented user interfaces and messaging services, e.g. `["CLI", "Telegram"]` |
| `access_requested` | string array | Documented credentials, permissions and resources, including optional access where identified |
| `headless` | string | `yes` for documented operation without a graphical session, `no` for a required graphical session, otherwise `unknown` |
| `parent_project` | string | Documented upstream project as owner/repository. A dependency alone does not establish parentage. |
| `verified_at` | string | UTC review date YYYY-MM-DD |

For unreviewed rows, set `verified` to `false` and `qualifies` to `unsure`. Use the literal string `"unknown"` for every unconfirmed review value, including missing commands and dates. Use `["unknown"]` for an unconfirmed array. A populated array lists confirmed examples and need not be exhaustive.

For confirmed listings, filter on `verified === true && qualifies === "yes"`. Keep unreviewed entries distinct from reviewed entries with unresolved questions. Render all upstream text as plain text. Hide copy controls for unknown commands. Never execute commands from the dataset.

## Rebuilding and auditing

Run `python3 scripts/build_agents.py` from the repository root to regenerate the snapshot offline. Run `python3 scripts/build_agents.py --check` to validate the reviews and check that the committed snapshot matches. The builder reads data only and never runs recorded commands.

Run `python3 -m unittest discover -s scripts` to test the contract offline. Run both checks before submitting a change. Validation checks evidence references for consistency and format. Source accuracy still requires inspecting upstream text at the recorded revision.

Keep the CSV header in the order shown above. Update the builder, contract and tests together before adding review fields. The builder rejects duplicate keys, unexpected fields and unknown repository references to prevent silent data loss.

[reviews.json](../data/reviews.json) is a separate object keyed by CSV `repo`. Add a record only after reviewing the README. Its presence sets `verified` to true. The other nine review fields above are copied into the website snapshot. These additional audit fields stay in the review file.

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
