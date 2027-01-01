import {
  Badge,
  categories,
  CategoryLabel,
  Layout,
  levels,
  date,
  number,
  root,
  type Category,
  type Data,
} from "./shared";

const descriptions: Record<Category, string> = {
  desktop:
    "A desktop app or web workspace where you interact with the assistant.",
  "own-computer":
    "An agent that works in its own computer, virtual machine or sandbox.",
  "computer-use":
    "An agent that operates a browser or desktop through the screen, mouse or keyboard.",
  messaging: "An assistant you give tasks to through a chat service.",
  harness:
    "A ready-to-use agent runtime, often controlled from the command line.",
  phone: "An assistant built to run on a phone or operate it.",
  "second-brain":
    "An agent that organizes, finds or acts on your notes and documents.",
};
const definitions = {
  Listed:
    "Found by search and judged from its description alone. Projects with an inconclusive review keep this label.",
  Verified:
    "An AI agent read the project’s README and license and found that it meets the inclusion rule. No person has checked it. OPAC has not installed or run the software.",
  Tested: "The setup steps ran in a clean container.",
};
export function About({ summary, levelTotals }: Data) {
  return (
    <Layout summary={summary} active="About">
      <article className="reference">
        <h1>About the census</h1>
        <p className="intro">
          The Open Personal Agents Census (OPAC) is a directory of open-source
          personal AI agents maintained by Remark Labs. It shows what each agent
          does, how to set it up and what evidence supports the listing.
        </p>
        <div className="reference-grid">
          <div className="sections">
            <section>
              <h2>What gets in</h2>
              <p>
                The{" "}
                <a
                  className="source"
                  href={root + "/blob/main/docs/INCLUSION.md"}
                >
                  inclusion rule
                </a>{" "}
                requires all of the following.
              </p>
              <ul className="list-disc pl-5 mt-4 space-y-3">
                <li>
                  <strong>Open source.</strong> An open-source license must
                  cover the code needed to run the agent. The agent may use a
                  paid model provider.
                </li>
                <li>
                  <strong>Usable without programming.</strong> You can install
                  it and give it a task. Building from source, running
                  documented commands, adding credentials and editing settings
                  are fine. You shouldn’t have to write the agent yourself.
                </li>
                <li>
                  <strong>Personal or general-purpose work.</strong> The agent
                  can manage a calendar, research a question or operate an app,
                  for example. Tools aimed primarily at software development
                  fall outside the census.
                </li>
                <li>
                  <strong>Recent activity.</strong>{" "}
                  {summary.days ? (
                    <>
                      A commit must fall within the {summary.days} days before
                      review, including the cutoff date.
                    </>
                  ) : (
                    "The project must have a recent commit."
                  )}{" "}
                  A push or release alone is insufficient.
                </li>
              </ul>
            </section>
            <section>
              <h2>Categories</h2>
              <p>Each agent’s category reflects how people primarily use it.</p>
              <dl className="rows">
                {(Object.keys(categories) as Category[]).map((key) => (
                  <div key={key}>
                    <dt>
                      <a href={"/directory/?category=" + key}>
                        <CategoryLabel value={key} />
                      </a>
                    </dt>
                    <dd>{descriptions[key]}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
          <aside id="labels" tabIndex={-1}>
            <h2>What each label means</h2>
            {levels.map((level) => (
              <div key={level} className="py-4 border-b">
                <div className="flex items-center justify-between">
                  <Badge level={level} />
                  {levelTotals && (
                    <strong className="font-semibold">
                      {number(levelTotals[level])}
                    </strong>
                  )}
                </div>
                <p className="mt-2">{definitions[level]}</p>
              </div>
            ))}
            <div className="py-4 border-b">
              <strong className="font-medium">Stale</strong>
              <p className="mt-2">
                {summary.days ? (
                  <>
                    No commit in the last {summary.days} days as of the review
                    date.
                  </>
                ) : (
                  "No recent commit was found."
                )}
              </p>
            </div>
            <div className="pt-4">
              <strong className="font-medium">Unconfirmed license</strong>
              <p className="mt-2">
                The review found no license file or clear statement establishing
                the license for the agent.
              </p>
            </div>
          </aside>
        </div>
        <div className="sections max-w-3xl">
          <section>
            <h2>Where the data comes from</h2>
            <p>
              We find projects through GitHub searches and curated lists. AI
              agents review each available README at a pinned revision and check
              the license and commit history. Each reviewed project page links
              to the README as it appeared at that revision.
            </p>
            <p>
              Browse the{" "}
              <a
                className="source"
                href={root + "/blob/main/data/reviews.json"}
              >
                review records
              </a>{" "}
              for the evidence behind each decision, including{" "}
              <a href="/exclusions/" className="source">
                exclusions
              </a>
              .
            </p>
          </section>
          <section>
            <h2>What OPAC does not do</h2>
            <p>
              OPAC does not install or run projects as part of listing or
              verification. It does not audit or endorse any project. Agents can
              ask for access to your email, files, shell or screen. Read the
              project’s own documentation before installing it.
            </p>
          </section>
          <section>
            <h2>Install commands</h2>
            <p>
              OPAC copies install commands from each project’s documentation.
              Treat them as unverified unless the entry is marked Tested. Only
              then has OPAC run the setup steps in a clean container.
            </p>
          </section>
          <section>
            <h2>Licenses and credits</h2>
            <p>
              The repository’s{" "}
              <a className="source" href={root + "/blob/main/LICENSE"}>
                MIT License
              </a>{" "}
              covers the OPAC software and associated documentation. The
              repository specifies no separate license for the census data.
              Descriptions and metadata come from each project’s public
              repository and remain under that project’s terms.
            </p>
            <p>
              Project names and marks belong to their owners. OPAC is not
              affiliated with any listed project.
            </p>
            <p>
              Fontsource supplies Inter under the{" "}
              <a className="source" href="https://openfontlicense.org/">
                SIL Open Font License
              </a>
              .{" "}
              <a className="source" href="https://lucide.dev/license">
                Lucide icons
              </a>{" "}
              use the ISC license, with Feather-derived icons under MIT. The
              GitHub mark belongs to GitHub.
            </p>
            <p>
              React, React DOM, Tailwind CSS, shadcn/ui, Radix Slot, clsx,
              tailwind-merge, csv-parse, Vite, its React and Tailwind plugins,
              and Prettier use the MIT license. Class Variance Authority,
              TypeScript and Playwright use the{" "}
              <a
                className="source"
                href="https://www.apache.org/licenses/LICENSE-2.0"
              >
                Apache License
              </a>
              .
            </p>
          </section>
          <section>
            <h2>Privacy</h2>
            <p>
              OPAC collects no personal data and uses no analytics or tracking
              cookies. Your browser stores your appearance preference and
              filters the directory locally. Searches and comparisons can appear
              in page URLs, which the hosting provider receives when you load
              them.
            </p>
          </section>
          <section>
            <h2>How to cite OPAC</h2>
            <p>
              Remark Labs. <cite>Open Personal Agents Census (OPAC).</cite>{" "}
              {summary.asOf ? (
                <>
                  Data as of{" "}
                  <time dateTime={summary.asOf}>{date(summary.asOf)}</time>.
                </>
              ) : (
                "Data date unavailable."
              )}{" "}
              <a href="https://opencensus.dev/" className="source">
                https://opencensus.dev/
              </a>
            </p>
          </section>
        </div>
      </article>
    </Layout>
  );
}
