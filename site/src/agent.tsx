import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  FlaskConical,
  ChartNoAxesColumn,
} from "lucide-react";
import {
  type Agent,
  type Summary,
  Layout,
  Badge,
  CategoryLabel,
  date,
  number,
  root,
} from "./shared";

function Setup({ a }: { a: Agent }) {
  const { setup, install } = a;
  return (
    <section>
      <h2>
        <FlaskConical />
        Setup
      </h2>
      {install && a.level !== "Tested" && (
        <div className="mb-4" data-install="">
          <p>
            Copied from this project's documentation. OPAC has not run it. Read
            the project's own instructions before running anything.
          </p>
          {install.remote && (
            <p>
              <strong>
                This command downloads and runs a script in one step.
              </strong>
            </p>
          )}
          <pre
            className="mt-4 p-4 rounded-md border bg-muted whitespace-pre-wrap text-sm"
            dir="ltr"
          >
            <code>{install.text}</code>
          </pre>
          <a className="source mt-4" href={install.url}>
            Installation instructions at reviewed revision{" "}
            <ArrowUpRight size={15} />
          </a>
        </div>
      )}
      {!setup ? (
        !install && (
          <p>No setup card is available. OPAC has not tested installation.</p>
        )
      ) : (
        <>
          <p className="font-medium">{setup.status}</p>
          {a.level === "Tested" ? (
            <p>
              These steps ran in a clean container. Your environment may differ.
            </p>
          ) : (
            <p>
              Unverified steps. OPAC has not confirmed that these instructions
              work.
            </p>
          )}
          {setup.body && (
            <pre className="mt-4 p-4 rounded-md border bg-muted whitespace-pre-wrap font-sans text-sm">
              {setup.body}
            </pre>
          )}
          <a
            className="source mt-4"
            href={root + "/blob/main/setups/" + setup.file}
          >
            View setup source <ArrowUpRight size={15} />
          </a>
        </>
      )}
    </section>
  );
}
export function AgentPage({ a, summary }: { a: Agent; summary: Summary }) {
  const facts = [
    ["Category", <CategoryLabel value={a.category} />],
    ["Stars", number(a.stars)],
    [
      "License",
      a.licenseUrl ? (
        <a className="text-primary hover:underline" href={a.licenseUrl}>
          {a.license}
        </a>
      ) : (
        a.license
      ),
    ],
    ["Language", a.language || "Unknown"],
    ["Activity", a.activity],
    ["Last push", date(a.last_push)],
  ] as const;
  return (
    <Layout summary={summary} active={a.excluded ? "Exclusions" : "Directory"}>
      <article className="details">
        <a
          className="inline-flex items-center gap-2 text-secondary mb-8"
          href={a.excluded ? "/exclusions/" : "/directory/"}
        >
          <ArrowLeft size={16} />
          {a.excluded ? "Exclusions" : "Directory"}
        </a>
        <div className="flex flex-wrap gap-4 items-center">
          <h1>{a.name}</h1>
          <Badge level={a.level} />
        </div>
        <a href={"https://github.com/" + a.repo} className="source mt-3">
          {a.repo}
          <ArrowUpRight size={15} />
        </a>
        <p className="intro max-w-3xl">{a.description}</p>
        <div className="detail-grid">
          <aside>
            <dl>
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-secondary mt-4 leading-5">
              {summary.days && (
                <>Activity reflects the {summary.days}-day window at review. </>
              )}{" "}
              A push alone does not establish a recent commit.
            </p>
          </aside>
          <div className="sections">
            <section>
              <h2>
                <BookOpen />
                {a.excluded
                  ? "Does not qualify"
                  : a.reviewed && a.level === "Listed"
                    ? "Review unresolved"
                    : "Census review"}
              </h2>
              <p>
                {a.reason ||
                  (a.excluded
                    ? "No reason was recorded. See the source for details."
                    : a.reviewed
                      ? "The project was reviewed against the inclusion rule."
                      : "This listing is based on the repository description. The README has not been checked.")}
              </p>
              <p className="text-[13px]">
                {a.reviewedAt && (
                  <>
                    Reviewed{" "}
                    <time dateTime={a.reviewedAt}>{date(a.reviewedAt)}</time>{" "}
                    ·{" "}
                  </>
                )}
                {a.readmeUrl ? (
                  <a className="source" href={a.readmeUrl}>
                    README at reviewed revision <ArrowUpRight size={14} />
                  </a>
                ) : (
                  "No README revision is recorded."
                )}
              </p>
              {!!a.channels?.length && (
                <p>
                  <strong>Interfaces</strong> · {a.channels.join(", ")}
                </p>
              )}
              {!!a.access?.length && (
                <p>
                  <strong>Access requested</strong> · {a.access.join(", ")}
                </p>
              )}
            </section>
            <section>
              <h2>
                <ChartNoAxesColumn />
                Benchmark coverage
              </h2>
              {a.benchmarks.length ? (
                <ul className="flex flex-wrap gap-2">
                  {a.benchmarks.map((label) => (
                    <li
                      className="border px-2 py-1 rounded-md bg-muted text-[13px]"
                      key={label}
                    >
                      {label}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No benchmark coverage is recorded.</p>
              )}
            </section>
            <Setup a={a} />
          </div>
        </div>
      </article>
    </Layout>
  );
}
