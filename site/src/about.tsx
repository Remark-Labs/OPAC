import { ArrowUpRight } from "lucide-react";
import {
  Badge,
  categories,
  CategoryLabel,
  Layout,
  levels,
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
    "Found through search and screened by description. Inclusion is still unconfirmed.",
  Verified:
    "A reviewer read the README and confirmed that the project meets the inclusion rule.",
  Tested:
    "The setup steps ran in a clean container. Results may differ on your machine.",
};
export function About({ agents, source, levelTotals }: Data) {
  const included = agents.filter((a) => !a.excluded);
  const unresolved = included.filter(
    (a) => a.reviewed && a.level === "Listed",
  ).length;
  return (
    <Layout source={source} active="About">
      <article className="reference">
        <h1>About the census</h1>
        <p className="intro">
          The Open Personal Agents Census is a Remark Labs project to document
          what personal AI agents can do and how to set them up.
        </p>
        <div className="reference-grid">
          <div className="sections">
            <section>
              <h2>What qualifies?</h2>
              <p>A project must meet all four conditions.</p>
              <ol className="list-decimal pl-5 mt-4 space-y-3">
                <li>
                  <strong>Open source.</strong> The code needed to run the agent
                  has an open-source license.
                </li>
                <li>
                  <strong>Usable without programming.</strong> You can install
                  it and give it a task. Shell commands and configuration are
                  fine.
                </li>
                <li>
                  <strong>Personal or general-purpose work.</strong> It can do
                  things like manage a calendar or research a question. Coding
                  alone is outside scope.
                </li>
                <li>
                  <strong>Recent activity.</strong> A commit landed in the 90
                  days leading up to review, on any branch.
                </li>
              </ol>
            </section>
            <section>
              <h2>How we found entries</h2>
              <p>
                We searched GitHub and followed curated lists. We screened
                repository descriptions in several rounds and assigned each
                candidate a category based on its main use.
              </p>
              <p>
                The source contains {number(agents.length)} candidates. The
                directory includes {number(included.length)} of them.{" "}
                {unresolved > 0 && (
                  <>
                    For {number(unresolved)}, a reviewer still needs evidence to
                    confirm inclusion.
                  </>
                )}
              </p>
              <a
                href={root + "/blob/main/data/agents.csv"}
                className="source mt-4"
              >
                Original search results <ArrowUpRight size={15} />
              </a>
            </section>
          </div>
          <aside>
            <h2>Verification levels</h2>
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
            <p className="mt-4">
              Each entry counts once. README review does not test installation.
              No level guarantees safety or benchmark performance.
            </p>
          </aside>
        </div>
        <section className="pt-6 border-t">
          <h2>Seven categories</h2>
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
      </article>
    </Layout>
  );
}
