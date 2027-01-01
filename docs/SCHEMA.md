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
