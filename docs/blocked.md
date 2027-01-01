# Open blockers

## Automatic Vercel deployments · 2027-01-01 UTC

[OPAC](https://opac-phi.vercel.app/) was deployed directly from the public GitHub repository. Vercel could build the requested revision, but its GitHub App needs organization approval before it can subscribe to new commits.

A Remark Labs administrator needs to [install the Vercel GitHub App](https://github.com/apps/vercel/installations/new) for `Remark-Labs/OPAC`. Then connect that repository to the existing `opac` project under **Settings → Git** with `main` as the production branch. Keep access to files outside `site` enabled and deployment skipping disabled. Confirm the next data-only merge produces a production deployment for the same commit.

## Missing upstream evidence · 2027-01-01 UTC

Two repositories returned no README through GitHub's README endpoint, and neither source tree listed one. Both stay unverified with eligibility set to `unsure`. A review can resume when upstream publishes a README or a maintainer identifies existing project documentation. No credentials or local action are needed.

- [DrakOutsideProton/rpocket-team-JKRiver](https://github.com/DrakOutsideProton/rpocket-team-JKRiver/tree/87d919dda4dfc74399a51b5e1ab9b65abf42ceb3)
- [TajEldritchoc/resp-cokuy-GO](https://github.com/TajEldritchoc/resp-cokuy-GO/tree/e6ba259f19ac3f2c57b11416124810d5d23a6f8f)
