# OPAC census

## Current snapshot · 2027-01-02 UTC

Of 1,252 candidates, **760 qualify, 471 fail, 17 remain unsure after review and four are unverified**. Three READMEs are missing and one is empty. The discovery queue has **three unjudged candidates**, all awaiting upstream evidence. The 1,248 reviews support 146 category corrections (119 qualifying) and no confirmed rebrands. Among qualifying agents, 650 have a setup excerpt, 33 have removal steps, 123 document headless use, 12 require a screen and 625 are unknown. No installation was tested.

## Original README review

The 2027-01-01 UTC snapshot covers all 860 candidates. **656 qualify under the [inclusion rules](INCLUSION.md)** based on documentation, licensing and repository activity. No installations were tested.

| Review stage | Candidates | Qualify | Fail | Reviewed but unsure | No README | Category corrections | Confirmed rebrands |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Top 50 by stars](PILOT.md) | 50 | 39 | 9 | 2 | 0 | 7 | 0 |
| Remaining candidates | 810 | 617 | 164 | 27 | 2 | 139 | 0 |
| Total | 860 | 656 | 173 | 29 | 2 | 146 | 0 |

The website data has 31 rows with `qualifies: "unsure"`. Filter on `verified` to distinguish the 29 inconclusive reviews from the [two missing READMEs](blocked.md). The category counts overlap the decisions. Of the 146 supported corrections, 118 concern qualifying agents. The original categories remain intact in both the CSV and website data.

## How to inspect a decision

Find the exact repository key in [reviews.json](../data/reviews.json). The record gives the decision, reviewed category, source revision and activity commit. The [schema](SCHEMA.md) explains how to turn each revision and path into a GitHub link. For example, the [Claktory README](https://github.com/claktory/claktory/blob/f48c0559cef522ce92adcac1ec34259356308211/README.md) distinguishes released binaries from private source. A public download alone does not satisfy the open-source rule.

The review used automated text searches to identify setup sections, interface names and permission references, followed by targeted inspection of relevant passages. The longer batch used README excerpts and targeted lookups, not a line-by-line manual audit of every file. Channel and access lists give documented examples. A matching line can describe an optional integration, a prerequisite or a platform-specific permission. Treat them as leads for checking the source. Unknown means evidence was insufficient.

Of the 656 qualifying agents, **552 have a documented installation command or setup excerpt and 29 have a removal command**. Some projects distribute downloads instead. Commands are untrusted text, may require extra setup, and can download changing content or need sensitive permissions. Consult the pinned source and inspect any scripts before use. A recorded command carries no security or compatibility guarantee.

## Activity and identity

Seven repositories had no branch tip within the inclusive 90-day window. For 24 others the review records an alternate branch as activity evidence, including 17 Dependabot branches. Some projects fail more than one condition. See the [dated decisions](decisions.md) for how automated commits and license terms were treated.

No two rows were confirmed as the same product under different names. That leaves several relationships worth distinguishing.

- CopilotKit's OpenDots and OpenFuse became interface skins for OpenBot. Both remain in the audit history and fail the standalone-agent rule.
- [OpenSuperBot](https://github.com/wolfqing/OpenSuperBot/blob/36cb5eeed1d9766454b7b7c72b2c1a448fc70ca7/README.md) previously used the name OpenGrokBot. The separate [nickylin/OpenGrokBot](https://github.com/nickylin/OpenGrokBot/blob/3ee82dfdbf9d8842b12414823e8277571e20ee9e/README.md) entry has a different owner. The name alone does not establish identity.
- [Studio1-OSS/OpenDuet](https://github.com/Studio1-OSS/OpenDuet/blob/d0427239699dfe2d4609b0d2c93161ce0e425f18/README.md) and [Studio1-OSS/OpenCrewBot](https://github.com/Studio1-OSS/OpenCrewBot/blob/4784e3abd96fc62ac5fd7a08f025102771a5bbaa/README.md) share setup text and examples. Their recorded histories are separate and neither README confirms a rename.

This is a dated review of the original candidate set. It cannot establish how many qualifying agents were omitted during discovery, especially among newer or less-starred projects.

## Operations log

- 2027-01-01 UTC · Merge bootstrap introduced protections and checks. Counts unchanged at 860 candidates, 656 qualifying, 173 failing, 29 reviewed unsure and two missing READMEs.
- 2027-01-01 UTC · Revisited 31 unresolved candidates. Asky and the Windows version of Jarvis qualify. Seven failed on scope, licensing or missing implementation. The other 20 reviewed cases remain unsure and both missing READMEs are still absent. The Windows route removed one category correction. See the [verification log](jobs/verification.md).
- 2027-01-01 UTC · [Discovery](jobs/discovery.md) refreshed all 860 repositories and added 395 candidates to the queue, with 0 flagged for duplicate descriptions. The refreshed set includes four archived repositories and seven without a commit in the window. Eligibility counts are unchanged.
- 2027-01-01 UTC · [Benchmark preparation](jobs/benchmarks.md) established screen-free operation for 25 more qualifying agents, increasing the documented total from 46 to 71. No eligibility changes, installations or model calls.
- 2027-01-01 UTC · [First discovery batch](jobs/verification.md) moved 14 candidates out of the queue. Agent Teams AI, Second Tongue and Hive qualify. Nine fail, and Jarvis and Actionbook remain unsure. The original 860 judgments and dated totals are unchanged.
- 2027-01-01 UTC · [Discovery batch 2](jobs/verification.md) examined 26 entries and moved 25 into the census. Six qualify, 18 fail and Agentlas OS remains unsure. One empty repository stays queued. Five more qualifying agents have setup excerpts and three more document headless use.
- 2027-01-01 UTC · [Discovery batch 3](jobs/verification.md) examined 30 entries through Dorothy and added 29 reviews. Six qualify, 20 fail and three remain unsure. Jarvis Ultimate stays queued pending interface evidence. Five more qualifying agents have setup excerpts, two document headless use and one requires an unlocked screen.
- 2027-01-01 UTC · [Discovery batch 4](jobs/verification.md) examined 30 entries through Dotfactory and added 28 reviews. Five qualify, 22 fail and KAIRO remains unsure. Ultron and Dotfactory stay queued. All five new qualifying agents document setup and screen-free use. CraftBot also documents removal.
- 2027-01-01 UTC · [Discovery batch 5](jobs/verification.md) added 30 reviews through FSB. Atomic Agents, DB-GPT, OpenDraft and FSB qualify. Twenty-four fail and two have unresolved license questions. Three more qualifying agents have setup excerpts, two document screen-free operation and one requires a graphical session.
- 2027-01-01 UTC · [Discovery batch 6](jobs/verification.md) examined 30 entries through IWE and added 28 reviews. Nine qualify and 19 fail. Databerry and Capy Brisa remain queued pending interface evidence. All nine qualifying agents have setup excerpts. Four document screen-free use, one requires a Windows desktop and four have unknown graphical requirements.
- 2027-01-01 UTC · [Discovery batch 7](jobs/verification.md) added 30 reviews through Letta. Eight qualify, 21 fail and AgentPilot remains unsure. All eight new qualifying agents have setup excerpts. Three document screen-free use and five have unknown graphical requirements. AITalk also documents removal.
- 2027-01-01 UTC · [Discovery batch 8](jobs/verification.md) added 30 reviews through amux. Eleven qualify and 19 fail. Nine more qualifying agents have setup excerpts. Six document screen-free use, one requires a graphical session and four have unknown graphical requirements. Two older paths now resolve to Mindstorm.
- 2027-01-01 UTC · [Discovery batch 9](jobs/verification.md) added 30 reviews through Orchestrator.inc. Ten qualify and 20 fail. All ten new qualifying agents have setup excerpts. Seven document screen-free operation, two require a graphical session and one has unknown graphical requirements. Four former paths now resolve to three current repositories.
- 2027-01-01 UTC · [Discovery batch 10](jobs/verification.md) added 30 reviews through RocketRide. Six qualify and 24 fail. All six qualifying agents have setup excerpts. Three document screen-free operation, two require a graphical session and one has unknown graphical requirements. Three former repository paths were confirmed.
- 2027-01-01 UTC · [Discovery batch 11](jobs/verification.md) examined 30 entries through MemoSync and added 29 reviews. Six qualify, 22 fail and LlamaAgents remains unsure. SG AI Android stays queued. All six qualifying agents have setup excerpts. Four document screen-free use and two have unknown graphical requirements. Eight former paths were confirmed.
- 2027-01-01 UTC · [Discovery batch 12](jobs/verification.md) added 30 reviews through data-to-paper. Seven qualify and 23 fail. All seven qualifying agents document setup, three support screen-free use and four have unknown graphical requirements. Lunaria also documents removal. Six repository redirects were confirmed.
- 2027-01-01 UTC · [Discovery batch 13](jobs/verification.md) finished the snapshot through PrivateGPT. Of the 55 IDs ahead of the cursor, 54 received reviews and Vine-77/JARVIS remains queued. Newly published DeskLab material resolved one earlier blocker. Of the 55 new reviews, 14 qualify and 41 fail. All 14 qualifying agents have setup excerpts, one has removal steps, six document screen-free use and eight have unknown graphical requirements. Five former paths were confirmed.
- 2027-01-01 UTC · [Rechecked all 33 unresolved entries](jobs/verification.md). Five now qualify and three fail, leaving 23 reviewed unsure and two missing READMEs. All five additions have setup excerpts, two document screen-free use and three have unknown screen requirements. Souz adds one qualifying category correction. The seven deferred discovery records are unchanged.
- 2027-01-01 UTC · [Rechecked seven deferred discoveries and 25 unresolved census entries](jobs/verification.md). Two browser interfaces could be classified. Jarvis Ultimate fails the task requirement and Deofolgifu’s Ultron lacks a README. Five discoveries remain queued. Qualifying counts and coverage are unchanged.
- 2027-01-01 UTC · [Rechecked five deferred discoveries and 26 unresolved census entries](jobs/verification.md). WrenAI qualifies with documented setup and screen-free use. Ace-052’s Jarvis and llamananodemo fail on task scope. The latter adds one phone category correction. All five discoveries remain queued. Halo’s latest commit day advanced, with no eligibility change.
- 2027-01-01 UTC · [Rechecked the five queued and 23 unresolved census entries](jobs/verification.md). DoroPet fails because its Windows app requires proprietary Cubism Core. Ten other reviews gained evidence and remain unsure. The five queue records, qualifying count and qualifying coverage are unchanged.
- 2027-01-01 UTC · [Rechecked five queued and 22 unresolved entries](jobs/verification.md). Databerry entered the census and failed activity. IMAI moved from unsure to no under its Commons Clause. Five other reviews gained evidence. Four discoveries remain queued. Qualifying totals and coverage are unchanged.
- 2027-01-01 UTC · [Rechecked four queued and 21 unresolved entries](jobs/verification.md). E2B Cookbook and Dabai support screen-free tasks. Halo requires a graphical session and KAIRO requests microphone and location access. All four remain unsure. No change to census totals, qualifying coverage or the queue.
- 2027-01-01 UTC · [Rechecked four queued and 21 unresolved entries](jobs/verification.md). Seven reviews changed. Dabot, Godmode and AgentCrew support screen-free requests. PandaDive and Altair need a graphical session. Porch Light gained access disclosures and Halo has a newer source revision. All seven remain unsure. Census totals, qualifying coverage and the queue are unchanged.
- 2027-01-01 UTC · [Rechecked four queued and 21 unresolved entries](jobs/verification.md). Eight reviews gained evidence. KAIRO supports screen-free research and AgentPilot requires a graphical session. Six reviews gained access disclosures. Eligibility totals, qualifying coverage and the four pending discoveries are unchanged.
- 2027-01-01 UTC · [Rechecked four queued and 21 unresolved entries](jobs/verification.md). Eliza qualifies through its local agent host, adding one setup excerpt and one screen-free route. Five other reviews gained access disclosures. Halo’s default revision advanced. All four discoveries remain queued.
- 2027-01-01 UTC · [Rechecked four queued and 20 unresolved entries](jobs/verification.md). Five reviews gained evidence on memory, code execution or task input. All five remain unsure. Census totals, qualifying coverage and the four deferred discoveries are unchanged.
- 2027-01-01 UTC · [Rechecked four queued and 20 unresolved entries](jobs/verification.md). Six reviews gained evidence on browser services, storage or data sharing. All six remain unsure. Census totals, qualifying coverage and the four deferred discoveries are unchanged.
- 2027-01-01 UTC · [Rechecked four queued and 20 unresolved entries](jobs/verification.md). Vine-77/JARVIS entered the census as an unverified computer-use candidate, reducing the queue to three. LlamaAgents gained a newer commit and push date. Review totals and qualifying coverage are unchanged.
- 2027-01-02 UTC · [Rechecked three queued and 21 unresolved entries](jobs/verification.md). Six reviews gained evidence about browser access, local storage, shared files or provider keys. No changes to eligibility, qualifying coverage or the queue.
