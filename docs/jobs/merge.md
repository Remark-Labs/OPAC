# Merge log

- 2026-12-31 (New York) · Check whether a documentation-only merge to `main` triggers an automatic OPAC production deployment.
- 2027-01-01 UTC · Resumed from the deployment probe. The last main commit a27a98f has a successful Vercel status and Production deployment 8998806787. No open PRs, prior protection or rulesets at intake. Enabled strict GitHub Actions checks for OPAC data, OPAC ownership and OPAC site, PR-only main including administrators, no force pushes or deletions. Bootstrap this workflow first. Next confirm the bootstrap SHA in Production and process the JSON and jobs PRs in order.
- 2027-01-01 04:03 UTC · All three required checks and Vercel passed at 109c826. Merged #16 at 97a0493. GitHub Production deployment 8998951341 succeeded for that SHA. Next process the canonical JSON PR.
