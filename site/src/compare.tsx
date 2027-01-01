import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Plus, Search, X } from "lucide-react";
import {
  Badge,
  CategoryLabel,
  Layout,
  url,
  number,
  date,
  type Agent,
  type Data,
} from "./shared";
import { Button } from "./components/ui/button";

const fields: [string, (a: Agent) => ReactNode][] = [
  ["Description", (a) => a.description],
  ["Category", (a) => <CategoryLabel value={a.category} />],
  ["Stars", (a) => number(a.stars)],
  ["License", (a) => a.license],
  ["Language", (a) => a.language || "Unknown"],
  ["Activity", (a) => a.activity],
  ["Last push", (a) => date(a.last_push)],
  ["Benchmarks", (a) => a.benchmarks.join(" · ") || "None recorded"],
  [
    "Setup",
    (a) =>
      a.setup?.status === "UNTESTED"
        ? "Unverified steps"
        : a.setup?.status || "No card",
  ],
  [
    "Repository",
    (a) => (
      <a className="source" href={"https://github.com/" + a.repo}>
        {a.repo}
        <ArrowUpRight size={14} />
      </a>
    ),
  ],
];
export function Compare({ agents, summary }: Data) {
  const [selected, setSelected] = useState<Agent[]>([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const clear = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    function read() {
      const repos = new URLSearchParams(location.search).getAll("agent");
      const matches = [...new Set(repos)]
        .flatMap((repo) => agents.find((a) => a.repo === repo) ?? [])
        .slice(0, summary.compareLimit);
      setSelected(matches);
      setOpen(false);
      setQuery("");
    }
    read();
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, [agents, summary.compareLimit]);
  function change(next: Agent[]) {
    setSelected(next);
    setOpen(false);
    setQuery("");
    history.pushState(null, "", compareUrl(next.map((a) => a.repo)));
    requestAnimationFrame(() =>
      (add.current ?? search.current ?? clear.current)?.focus(),
    );
  }
  const term = query.trim().toLowerCase();
  const matches = agents.filter(
    (a) =>
      !selected.includes(a) &&
      (a.repo.toLowerCase().includes(term) ||
        a.name.toLowerCase().includes(term)),
  );
  const results = matches
    .sort(
      (a, b) =>
        Number(b.repo.toLowerCase() === term) -
          Number(a.repo.toLowerCase() === term) || b.stars - a.stars,
    )
    .slice(0, 10);
  return (
    <Layout summary={summary} active="Compare">
      <article className="pt-10 sm:pt-14">
        <h1>Compare agents</h1>
        <p className="intro">
          Choose up to {summary.compareLimit} agents. Share the page URL to keep
          this comparison.
        </p>
        <div className="flex flex-wrap items-center gap-3 mt-7 mb-5">
          <span role="status" className="text-secondary mr-auto">
            {selected.length} of {summary.compareLimit} selected
          </span>
          {selected.length > 0 && (
            <Button variant="ghost" ref={clear} onClick={() => change([])}>
              Clear all
            </Button>
          )}
          {selected.length > 0 && selected.length < summary.compareLimit && (
            <Button
              ref={add}
              aria-expanded={open}
              onClick={() => {
                setOpen(!open);
                requestAnimationFrame(() => search.current?.focus());
              }}
            >
              <Plus size={16} />
              Add agent
            </Button>
          )}
        </div>
        {(!selected.length || open) && (
          <div
            className="picker mb-6"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setOpen(false);
                setQuery("");
                add.current?.focus();
              }
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                const items = Array.from(
                  e.currentTarget.querySelectorAll<HTMLElement>("input,button"),
                );
                const i = items.indexOf(document.activeElement as HTMLElement);
                e.preventDefault();
                items[
                  (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) %
                    items.length
                ]?.focus();
              }
            }}
          >
            <label className="control">
              <Search size={18} />
              <input
                ref={search}
                aria-label="Search agents to compare"
                placeholder="Search by agent or repository…"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && results.length)
                    change([...selected, results[0]]);
                }}
              />
            </label>
            <p className="text-secondary text-[13px] mt-5 mb-2" role="status">
              {!results.length
                ? "No matching agents. Try another name."
                : query
                  ? matches.length > 10
                    ? "Top 10 matches · Type more to narrow the results"
                    : "Matching agents"
                  : "Most starred agents"}
            </p>
            {results.map((a) => (
              <button
                className="pick"
                key={a.repo}
                onClick={() => change([...selected, a])}
              >
                <span className="min-w-0 text-left">
                  <strong className="block truncate font-semibold">
                    {a.name}
                  </strong>
                  <span className="text-secondary text-[13px] block truncate">
                    {a.repo}
                  </span>
                </span>
                <Badge level={a.level} />
                <Plus className="text-secondary" size={17} />
              </button>
            ))}
          </div>
        )}
        {selected.length > 0 && (
          <div
            className="table-frame comparison-frame"
            tabIndex={0}
            role="region"
            aria-label="Selected agents"
          >
            <table
              className={
                "comparison " +
                [
                  "min-w-[356px]",
                  "min-w-[578px]",
                  "min-w-[800px]",
                  "min-w-[1022px]",
                ][selected.length - 1]
              }
              aria-label="Agent comparison"
            >
              <thead>
                <tr>
                  <th scope="col">Agent</th>
                  {selected.map((a) => (
                    <th key={a.repo} scope="col">
                      <div className="flex gap-2 justify-between items-start mb-2">
                        <a
                          href={url(a)}
                          className="font-semibold text-ink text-base"
                        >
                          {a.name}
                        </a>
                        <button
                          aria-label={"Remove " + a.repo}
                          className="p-1"
                          onClick={() =>
                            change(selected.filter((item) => item !== a))
                          }
                        >
                          <X size={16} />
                        </button>
                      </div>
                      <Badge level={a.level} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {fields.map(([label, field]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {selected.map((a) => (
                      <td key={a.repo}>{field(a)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </Layout>
  );
}
export function compareUrl(repos: string[]) {
  const params = new URLSearchParams();
  repos.forEach((repo) => params.append("agent", repo));
  return "/compare/" + (params.size ? "?" + params : "");
}
