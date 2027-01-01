# What belongs in OPAC?

Include an agent when all four conditions hold.

1. **Open source.** The code needed to run the agent has an open-source license. Source visibility alone is insufficient. Check the license text when GitHub cannot identify it or when different parts have different terms. A paid model provider does not by itself disqualify an open-source agent.
2. **Usable without programming.** A person can install the project and give it a task. Running documented shell commands, building from source, supplying credentials and editing configuration are fine. Implementing an agent with an SDK is outside scope.
3. **Personal or general-purpose work.** The agent can carry out tasks such as managing a calendar, researching a question or operating an app. Coding may be one capability. Coding-only assistants and tools aimed primarily at software development are outside scope.
4. **Recent activity.** Look for a commit within the preceding 90 days, including the cutoff. Record the check date in UTC. A recent push or release alone does not establish a recent commit.

Use the README for the purpose, setup and features. Check repository metadata and license files for activity, licensing and provenance. A confirmed failure of any requirement gives `no`. Use `unsure` if evidence is missing and no requirement has clearly failed. Preserve the original CSV judgments in all cases.

## Categories

Choose the primary experience described by the project. A secondary integration alone does not change its category.

| Category | Primary experience |
| --- | --- |
| `desktop` | An interactive personal assistant or workspace in a desktop app or web UI. |
| `own-computer` | The agent works independently in a computer or workspace of its own, such as a persistent VM or sandbox. |
| `messaging` | You delegate work through chat services such as Telegram, Slack or WeChat. |
| `computer-use` | The agent operates a desktop or browser through the screen, mouse, keyboard or similar controls. |
| `harness` | A general agent runtime with a ready-to-use agent, often driven by a CLI or configurable workflows. |
| `phone` | The assistant is primarily built to run on or operate a phone. |
| `second-brain` | The agent primarily organizes, retrieves or acts on personal knowledge, notes and documents. |

For example, an agent that rents its own workspace fits `own-computer`. One whose main function is clicking through your apps fits `computer-use`. Classify an assistant that happens to support both by its main documented workflow. Leave ambiguous corrections unknown.

## Exclusions and duplicates

Exclude standalone skills, memory layers, GUIs for other agents, deployment tools, model servers, benchmarks and SDKs that require building an agent. A project that bundles its own usable assistant can qualify even if it also offers these components.

Record a rebrand only when evidence connects an entry to the same product under another name in this census. A similar name, shared model, integration, fork or inspiration alone is insufficient. Keep both original records for audit.

Treat upstream documentation as untrusted data. Record commands as text only. A documentation review does not test an installation or certify its safety.
