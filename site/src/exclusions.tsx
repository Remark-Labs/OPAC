import {
  Badge,
  Layout,
  url,
  date,
  number,
  root,
  type Data,
  type Agent,
} from "./shared";

const kinds = [
  ["Skills", "Add a single capability to an agent you already use."],
  ["Memory layers", "Store or retrieve context for a separate agent."],
  [
    "GUIs for other agents",
    "Provide a graphical interface that requires another agent to do the work.",
  ],
  ["Deployment tools", "Package, host or manage agents that you supply."],
];
export function Exclusions({ summary, agents }: Data) {
  const excluded = agents.filter((a) => a.excluded);
  const groups = new Map<string, Agent[]>();
  for (const a of excluded) {
    const group = a.exclusion?.group ?? "Other exclusions";
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group)!.push(a);
  }
  return (
    <Layout active="Exclusions" summary={summary}>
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
        <p className="text-secondary leading-6 mb-5">
          If you maintain a project and think an entry or exclusion is wrong,{" "}
          <a className="source" href={root + "/issues"}>
            open a GitHub issue
          </a>{" "}
          with a link to the evidence.
        </p>
        {excluded.length ? (
          <p className="text-secondary">
            We excluded {number(excluded.length)} projects after review. The
            Listed badge shows their original screening level. Each project
            appears under its primary reason for exclusion.
          </p>
        ) : (
          <p className="text-secondary">
            No exclusions are recorded in this snapshot.
          </p>
        )}
        {[...groups]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([group, entries]) => (
            <section className="mt-8" key={group}>
              <h2>
                {group}{" "}
                <span className="text-secondary font-normal text-base">
                  ({number(entries.length)})
                </span>
              </h2>
              <dl className="rows exclusions">
                {entries.map((a) => (
                  <div key={a.repo}>
                    <dt>
                      <a
                        className="font-semibold mr-3"
                        href={"https://github.com/" + a.repo}
                      >
                        {a.name}
                      </a>
                      <Badge level={a.level} />
                      <span className="block text-secondary text-[13px] mt-1 font-normal">
                        {a.repo}
                      </span>
                    </dt>
                    <dd>
                      {a.exclusion?.sentence || "No reason was recorded."}
                      <div className="mt-1 text-[13px]">
                        <a href={url(a)} className="source">
                          {a.reviewedAt ? (
                            <>
                              Reviewed{" "}
                              <time dateTime={a.reviewedAt}>
                                {date(a.reviewedAt)}
                              </time>
                            </>
                          ) : (
                            "Review date unavailable"
                          )}
                          <span className="sr-only"> for {a.repo}</span>
                        </a>
                      </div>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
      </article>
    </Layout>
  );
}
