# OPAC verification pilot

On 2027-01-01 UTC, we reviewed the 50 highest-starred repositories in the original CSV, from OpenClaw (397,211 stars) through Yao (8,421). The [full review](CENSUS.md) covers the subsequent work on the other 810 candidates. This popularity-selected sample cannot estimate the error rate for the whole census.

**39 qualify, 9 fail and 2 remain unresolved.** Seven original categories have a supported correction. No rebrand of another census entry was confirmed. Category corrections overlap inclusion decisions.

We read the READMEs, checked license and commit evidence, and recorded documented setup commands without executing them. The [review records](../data/reviews.json) pin the source revisions. Across all 50 reviews, 47 have an installation command or documented setup steps and only 3 have a confirmed uninstall command. Commands can require additional setup, credentials or elevated permissions. Review the upstream instructions before use.

## Exclusions and open questions

| Source | Decision | Evidence |
| --- | --- | --- |
| [stablyai/orca](https://github.com/stablyai/orca/blob/8220792f925b617cab49049c311c277d5af606d1/README.md) | no | Orca coordinates existing coding agents such as Claude Code and Codex in worktrees and pull request workflows. |
| [paperclipai/paperclip](https://github.com/paperclipai/paperclip/blob/f706fd3519414997881b25754c58551cb87d3535/README.md) | no | Paperclip manages the agents a team brings, including assignments, budgets and approvals. It is an orchestration dashboard. |
| [lobehub/lobehub](https://github.com/lobehub/lobehub/blob/6d02cbdf054d7add3a9d896caec644000938399a/LICENSE) | no | The LobeHub Community License requires a commercial license to develop and distribute derivative works. |
| [openinterpreter/openinterpreter](https://github.com/openinterpreter/openinterpreter/blob/60fe0c1209337e5b38000907ee2ea8139923c303/README.md) | no | The current README describes a coding agent optimized for low-cost models and identifies it as a Codex fork. |
| [langchain-ai/deepagents](https://github.com/langchain-ai/deepagents/blob/86e79284bd2fe9dfa37463da2394714257206dd7/README.md) | no | General use requires constructing and invoking an agent in Python or JavaScript. The ready-made terminal product targets coding. |
| [different-ai/openwork](https://github.com/different-ai/openwork/blob/2d29f5eafdbcbd1ffec7eb6afc9123aaeda7fa70/README.md) | no | OpenWork describes a desktop workspace built on OpenCode and an MCP integration for existing agents. It falls under the GUI exclusion. |
| [openbot-hub/openbot](https://github.com/openbot-hub/openbot/blob/38b01aa36e4406607f97e58288e4ef56472ac86b/LICENSE) | no | The PolyForm Noncommercial license restricts commercial use. The desktop workspace runs agents under the user account by default. |
| [elizaOS/eliza](https://github.com/elizaOS/eliza/blob/67b45a8fdd97b3123043c4f10437ffe9a4d9d763/README.md) | unsure | The README describes specifications, generated contracts and QA fixtures. It does not establish how a person installs and uses the assistant. |
| [CopilotKit/OpenBot](https://github.com/CopilotKit/OpenBot/blob/f88ab113a914d86f1b16a8846b5d856c8cd46d3b/README.md) | unsure | The application template is MIT licensed, but even local use requires a separate CopilotKit Intelligence license. Open-source terms for that runtime are unconfirmed. |
| [HarnessMD/munder-difflin](https://github.com/HarnessMD/munder-difflin/blob/a2fa608d65ea72e91e9d36669fb462c170e7c300/README.md) | no | The desktop office assigns roles to existing agent CLIs. Each worker requires a separate engine and operates on the user’s computer. |
| [YaoApp/yao](https://github.com/YaoApp/yao/blob/1a2fe31195bf7a302bc4ff799e6b1117bdaa4ac6/LICENSE) | no | The modified Apache license imposes commercial licensing conditions and requires preservation of the certificate verification system. |

## Category corrections

The website snapshot retains the original category. The review records store these corrections separately. A project without a supported replacement category does not count as a correction.

| README | Original | Reviewed | Reason |
| --- | --- | --- | --- |
| [openinterpreter/openinterpreter](https://github.com/openinterpreter/openinterpreter/blob/60fe0c1209337e5b38000907ee2ea8139923c303/README.md) | computer-use | harness | The current version emulates coding harnesses in the terminal. |
| [danielmiessler/LifeOS](https://github.com/danielmiessler/LifeOS/blob/37547d595bd35cb193bb96f90a46a7763bbcaf7e/README.md) | desktop | harness | A CLI harness orchestrates goal-directed work. The menu bar app is optional. |
| [openbot-hub/openbot](https://github.com/openbot-hub/openbot/blob/38b01aa36e4406607f97e58288e4ef56472ac86b/README.md) | own-computer | desktop | The default workspace runs on the user’s desktop with the user’s permissions. |
| [agent0ai/agent-zero](https://github.com/agent0ai/agent-zero/blob/bba5a51b2577faca38e34af8a6a3dfc70bfad720/README.md) | desktop | own-computer | The assistant runs in its own Linux workspace. |
| [rowboatlabs/rowboat](https://github.com/rowboatlabs/rowboat/blob/f51585517b0911e8db4d209e3b9e920dd483e63f/README.md) | own-computer | desktop | The personal assistant indexes work on the user’s machine and joins group chats. |
| [spinabot/brigade](https://github.com/spinabot/brigade/blob/6aa84b6ba9c749951a2f6801f887bfdc1d86bdc8/README.md) | desktop | harness | A terminal runtime or headless gateway manages an agent crew. |
| [HarnessMD/munder-difflin](https://github.com/HarnessMD/munder-difflin/blob/a2fa608d65ea72e91e9d36669fb462c170e7c300/README.md) | own-computer | desktop | The desktop office launches signed-in CLIs on the user’s machine. |

## Activity and identity

The rule accepts a commit on any repository branch, including automated dependency updates. Three repositories have an older default branch and only Dependabot branches with recent commits. The links below point to the qualifying commits.

- [FoundationAgents/OpenManus](https://github.com/FoundationAgents/OpenManus/commit/ca31156bbbc667ebe19f9bdd59dd88342382c92e) on 2026-11-02. Default branch tip dated 2026-08-16.
- [sipeed/picoclaw](https://github.com/sipeed/picoclaw/commit/7ff4a3aff89e7f88b4950f8273650757df17148a) on 2026-12-31. Default branch tip dated 2026-08-19.
- [nearai/ironclaw](https://github.com/nearai/ironclaw/commit/35cf9302d0dbabc1e09ce106f33113d693369148) on 2026-11-08. Default branch tip dated 2026-09-10.

[zhayujie/CowAgent](https://github.com/zhayujie/CowAgent/blob/98a72bbaf5049fb42ed9f9f59e4d303060bf79e5/README.md) previously used chatgpt-on-wechat, [danielmiessler/LifeOS](https://github.com/danielmiessler/LifeOS/blob/37547d595bd35cb193bb96f90a46a7763bbcaf7e/README.md) used PAI, and [EKKOLearnAI/ekko-studio](https://github.com/EKKOLearnAI/ekko-studio/blob/14eba9a68bfcbf737b7edb1022cf8c648743885c/README.md) used Hermes Studio or Hermes Web UI. None of these former names appears as another census entry. Open Interpreter identifies itself as a Codex fork. A fork, integration or shared name alone does not establish a rebrand.
