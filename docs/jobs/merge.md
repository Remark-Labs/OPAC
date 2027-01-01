# Merge log

- 2026-12-31 (New York) · Check whether a documentation-only merge to `main` triggers an automatic OPAC production deployment.
- 2027-01-01 UTC · Resumed from the deployment probe. The last main commit a27a98f has a successful Vercel status and Production deployment 8998806787. No open PRs, prior protection or rulesets at intake. Enabled strict GitHub Actions checks for OPAC data, OPAC ownership and OPAC site, PR-only main including administrators, no force pushes or deletions. Bootstrap this workflow first. Next confirm the bootstrap SHA in Production and process the JSON and jobs PRs in order.
