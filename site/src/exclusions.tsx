import { Badge, Layout, url, type Data } from "./shared";

const kinds = [
  ["Skills", "Add a single capability to an agent you already use."],
  ["Memory layers", "Store or retrieve context for a separate agent."],
  [
    "GUIs for other agents",
    "Provide a graphical interface that requires another agent to do the work.",
  ],
  ["Deployment tools", "Package, host or manage agents that you supply."],
];
export function Exclusions({ source, agents }: Data) {
  const excluded = agents.filter((a) => a.excluded);
  return (
    <Layout active="Exclusions" source={source}>
      <article className="reference">
        <h1>What we left out</h1>
        <p className="intro">
          A project needs its own usable personal agent to meet the{" "}
          <a
            className="text-primary underline underline-offset-4"
            href="/about/"
          >
            inclusion rule
          </a>
          . These tools are outside the census when they stand alone.
        </p>
        <dl className="rows my-8 border-y">
          {kinds.map(([kind, reason]) => (
            <div key={kind}>
              <dt>{kind}</dt>
              <dd>{reason}</dd>
            </div>
          ))}
        </dl>
        <h2>
          Does not qualify{" "}
          <span className="text-secondary font-normal text-base">
            ({excluded.length})
          </span>
        </h2>
        {!excluded.length ? (
          <p className="text-secondary">
            No exclusions are recorded in this snapshot.
          </p>
        ) : (
          <>
            <p className="text-secondary leading-6 mb-5">
              These projects were originally Listed. Reviewers excluded them
              from the directory for the reasons below.
            </p>
            <dl className="rows exclusions">
              {excluded.map((a) => (
                <div key={a.repo}>
                  <dt>
                    <a className="font-semibold mr-3" href={url(a)}>
                      {a.name}
                    </a>
                    <Badge level={a.level} />
                    <span className="block text-secondary text-[13px] mt-1 font-normal">
                      {a.repo}
                    </span>
                  </dt>
                  <dd>
                    {a.reason || (
                      <>
                        The source gives no separate reason.{" "}
                        <a href={url(a)} className="source">
                          See the review record
                        </a>
                      </>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </article>
    </Layout>
  );
}
