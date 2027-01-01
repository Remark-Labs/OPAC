# Site decisions

## 2026-12-31

- Keep the decision and blocker logs in site/docs because site is the only writable project directory.
- Use the checked-out data at build time. The CSV on main has 860 unique repositories and 821 distinct display names, so repository paths identify entries. Support the proposed JSON fields without copying the data branch.
- Count each project at its highest supported level. A review only confers Verified when the project also qualifies. Preserve CHECK as an unresolved license and the 90-day flag as a snapshot, since last push alone cannot prove a commit.
- Generate static HTML with Vite and React and hydrate interactive pages. Pagination keeps the table small while search and sorting use the complete local index.
- Vercel needs access to the repository above the site root for its read-only inputs. No deployment or domain changes are part of this work.
- The review pilot merged while work began. Prefer its JSON over the earlier all-Listed assumption. Omit rejected candidates from discovery and comparison, retain their audit pages and show the original Listed level alongside the exclusion. Inconclusive reviews stay Listed with a visible explanation on the detail page. The pilot yields 812 Listed, 39 Verified, 0 Tested and 9 exclusions.
- Setup evidence is displayed as escaped plain text on the individual page. A conflicting index or missing status on a present card prevents Tested status. Commands recorded during README review are omitted. The optional setups directory is absent on main, so fixtures exercise its four statuses.
- Base the inclusion rule and seven category descriptions on the data team's inclusion document. Compute counts from the snapshot, and link categories to filtered views. The collection notes support search and curated lists but do not specify exact queries, so the page does not claim a reproducible search strategy.
- Comparison uses up to four distinct repository identifiers in the URL, so readers can share a selection without accounts or storage. Narrow screens scroll within the table and retain the row labels.
- Run route and evidence validation inside the build so it also runs when no repository checks are configured. Scan the site sources explicitly for Tailwind classes because the repository-level Git ignore file includes the site directory.
- Default to Dark even when the operating system prefers light. Store only the explicit appearance choice on this device. Resolve the saved choice before CSS paints, including on static pages where loading React would be unnecessary.
- Make the root a search page and place the full directory at /directory/. Preserve existing root links with filters, sort or page parameters. Enter submits a directory search unless the reader deliberately selects an agent suggestion. Empty searches browse all agents.
- Keep the existing Inter typeface and blue palette. Adapt the reference’s centered search, category counts and line art using original SVG curves and OPAC’s own data. All counts and suggestions omit excluded records.
- Apply the 100-agent threshold to the three verification levels on the homepage, directory and About page. Recalculate at build time using included agents only. Keep category shortcuts, result counts, level definitions, filters and individual badges available.

## 2026-12-31 · Public reference pages

- Build one snapshot for all pages. The newest known UTC review date includes exclusions because the exclusions page is part of the census. Directory totals and open tasks omit exclusions. Each agent contributes its highest supported level once, while separate open tasks can overlap.
- Show level totals in the shared footer as requested. Keep the existing threshold for prominent totals. Link each count to its directory filter and explain the labels below the homepage introduction.
- Join the current review array by permanent ID, so renames retain their evidence. Support older snapshots keyed by case-insensitive repository path. Use the recorded category when known. Read explicit project-wide license statements from review evidence, retaining qualifications and restrictions. A path or a license for a component alone cannot establish the agent’s license. Leave unresolved grants unconfirmed. Do not change the baseline files.
- Use the activity interval from the census field name. Compare UTC dates against the recorded review date, including commits on the cutoff. Keep the original activity flag as a fallback when commit evidence is unavailable.
- The reviews give prose reasons. Group each exclusion by its first recorded finding and quote that sentence, with a link to the complete review on the project page. This avoids counting the same project under multiple reasons.
- Record site blockers here in site/docs to respect the site-only scope. Link to the recorded README path at its full revision when available. Missing revisions have no inferred link.
