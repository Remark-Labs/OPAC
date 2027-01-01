import { Layout, number, root, url, type Data, type Agent } from "./shared";

export function Contribute({ agents, summary }: Data) {
  const included = agents.filter((a) => !a.excluded);
  const tasks: [string, Agent[]][] = [
    ["Eligibility marked unsure", included.filter((a) => a.unsure)],
    [
      "Unconfirmed license",
      included.filter((a) => a.license === "Unconfirmed"),
    ],
    ["Unknown headless support", included.filter((a) => a.unknownHeadless)],
    [
      "No uninstall command recorded",
      included.filter((a) => a.missingUninstall),
    ],
  ];
  return (
    <Layout summary={summary} active="Contribute">
      <article className="reference">
        <h1>Contribute</h1>
        <p className="intro">
          Help keep the census accurate. Include a link to a source that shows
          the value you’re proposing for every change.
        </p>
        <div className="reference-grid">
          <div className="sections">
            <section>
              <h2>Ways to help</h2>
              <dl className="rows">
                <div>
                  <dt>
                    <a
                      className="source"
                      href={root + "/issues/new?title=Correction%3A%20"}
                    >
                      Report an error
                    </a>
                  </dt>
                  <dd>
                    Link to the OPAC entry and explain what needs correcting.
                  </dd>
                </div>
                <div>
                  <dt>
                    <a
                      className="source"
                      href={root + "/issues/new?title=Agent%20suggestion%3A%20"}
                    >
                      Suggest an agent
                    </a>
                  </dt>
                  <dd>
                    Share its repository and show how it meets the{" "}
                    <a className="source" href="/about/">
                      inclusion rule
                    </a>
                    .
                  </dd>
                </div>
                <div>
                  <dt>
                    <a className="source" href={root + "/compare"}>
                      Fix a record
                    </a>
                  </dt>
                  <dd>
                    Open a pull request with the correction and link to the
                    supporting documentation.
                  </dd>
                </div>
              </dl>
            </section>
            <section>
              <h2>Open tasks</h2>
              <p>
                These lists cover agents in the directory. An entry can appear
                in several lists. Headless support means the agent can run
                without a graphical session.
              </p>
              <div className="mt-4">
                {tasks.map(([label, entries]) => (
                  <details key={label} className="border-t">
                    <summary className="cursor-pointer py-4 font-medium">
                      {label}{" "}
                      <span className="text-secondary">
                        ({number(entries.length)})
                      </span>
                    </summary>
                    <ul>
                      {entries.map((a) => (
                        <li
                          className="flex items-center justify-between py-2 gap-3"
                          key={a.repo}
                        >
                          <a
                            className="text-primary hover:underline wrap-anywhere"
                            href={url(a)}
                          >
                            {a.repo}
                          </a>
                          <span className={"badge " + a.level}>{a.level}</span>
                        </li>
                      ))}
                    </ul>
                    {!entries.length && (
                      <p className="pb-4">No open tasks in this group.</p>
                    )}
                  </details>
                ))}
                <div className="border-t py-4 font-medium">
                  Not yet tested{" "}
                  <span className="text-secondary">
                    ({number(summary.count - summary.totals.Tested)})
                  </span>
                </div>
              </div>
            </section>
          </div>
          <aside>
            <h2>How review works</h2>
            <p className="mt-3">
              An AI agent checks your source first. Changes merge when automated
              checks pass.
            </p>
          </aside>
        </div>
      </article>
    </Layout>
  );
}
