# Build and review OPAC

Use Node 22.12 or newer. From the repository root, this local preview mounts the data read-only and gives the container write access to the site. Dependencies live in the container.

```sh
docker run --rm -p 127.0.0.1:4173:4173 \
  -v "$PWD:/project:ro" -v "$PWD/site:/project/site" \
  -v /project/site/node_modules -w /project/site node:22-bookworm-slim \
  sh -c 'npm ci && npm test && npm run build && npm run preview -- --host 0.0.0.0'
```

Open http://localhost:4173/ and check the homepage, the directory, an agent page, About, Exclusions, Contribute and Compare against [the design tokens](../DESIGN.md). Press `/` to focus search. Type a term and press Enter to open the filtered directory, or select a suggestion with the arrow keys and Enter. In the directory, Tab through the filters and sort buttons, and select agents for comparison with Space. In the comparison search, use the arrow keys and Enter. Test a narrow viewport and a shared URL.

## Inputs and checks

The build reads the adjacent data directory. It prefers agents.json and otherwise parses agents.csv. When available, reviews.json supplies the pinned evidence, corrections and commit activity. The setups directory and its INDEX.csv are optional. The generated site needs no data files at runtime.

The test suite uses temporary fixtures under site. The production build type-checks the app, prerenders the pages, then verifies every detail page, internal link target, directory membership, level, unverified setup warning, pinned review link, footer and contribution list. A failed check exits with an error. Rebuild when input files change.

## Vercel settings

Use the Git repository with **Root Directory** set to `site`. Enable **Include source files outside of the Root Directory in the Build Step** so the build can read sibling directories. Ensure changes to data or setups trigger a rebuild if using automatic builds. The Vite preset, build command, output directory and static asset caching are in [vercel.json](../vercel.json). No runtime environment variables are required.

## Browser regression checks

After building, run `npm run test:browser` in a container with Chromium. Set `CHROMIUM_PATH` if its executable is outside `/usr/bin/chromium`. The test starts and closes a local preview, checks all three appearances, exercises keyboard suggestions and search submission, and follows an old directory link. It also navigates to the label definitions, expands the contribution lists and checks the exclusion groups on desktop and phone screens.
