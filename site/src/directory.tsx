import { compareUrl } from "./compare";
import { Columns2 } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Layers,
  Scale,
  Search,
  Star,
  ListFilter,
  X,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import {
  Badge,
  CategoryLabel,
  Layout,
  categories,
  levels,
  number,
  date,
  type Data,
  url,
} from "./shared";
import { Button } from "./components/ui/button";

const columns = {
  name: "Agent",
  category: "Category",
  stars: "Stars",
  license: "License",
  last_push: "Last push",
  level: "Level",
};
type Key = keyof typeof columns;
const keys = Object.keys(columns) as Key[];
const defaults = {
  q: "",
  category: "",
  license: "",
  level: "",
  min: "",
  sort: "stars" as Key,
  desc: true,
  page: 1,
};
const pageSize = 25;
function readQuery() {
  const p = new URLSearchParams(location.search);
  const v = { ...defaults };
  for (const k of ["q", "category", "license", "level", "min"] as const)
    v[k] = p.get(k) || "";
  const key = p.get("sort") as Key;
  if (keys.includes(key)) v.sort = key;
  v.desc = p.get("desc") !== "false";
  v.page = Math.max(1, parseInt(p.get("page") || "1") || 1);
  return v;
}
function Select({
  icon: Icon,
  label,
  value,
  options,
  onChange,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  options: string[][];
  onChange: (s: string) => void;
}) {
  return (
    <label className={"control relative " + (value ? "selected" : "")}>
      <Icon size={16} />
      <span className="truncate">
        {options.find(([key]) => key === value)?.[1] || label}
      </span>
      <ChevronDown size={15} className="ml-auto" />
      <select
        className="absolute inset-0 w-full cursor-pointer opacity-0"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">
          All {label === "Category" ? "categories" : label.toLowerCase() + "s"}
        </option>
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Directory({ agents, source }: Data) {
  const [comparing, setComparing] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [state, setState] = useState(defaults);
  const search = useRef<HTMLInputElement>(null);
  const table = useRef<HTMLTableElement>(null);
  useEffect(() => {
    const restore = () => setState(readQuery());
    restore();
    function shortcut(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !(
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLSelectElement
        )
      ) {
        e.preventDefault();
        search.current?.focus();
      }
    }
    addEventListener("keydown", shortcut);
    addEventListener("popstate", restore);
    return () => {
      removeEventListener("keydown", shortcut);
      removeEventListener("popstate", restore);
    };
  }, []);
  function update(patch: Partial<typeof defaults>) {
    const next = { ...state, page: 1, ...patch };
    setState(next);
    const params = new URLSearchParams();
    for (const key of Object.keys(next) as (keyof typeof next)[])
      if (next[key] !== defaults[key]) params.set(key, String(next[key]));
    history.replaceState(null, "", params.size ? "?" + params : "/");
  }
  const { q, category, level, license, min, desc, sort } = state;
  const query = q.trim().toLowerCase();
  const filtered = agents.filter(
    (a) =>
      (!query ||
        [a.name, a.repo, a.description, a.language]
          .join(" ")
          .toLowerCase()
          .includes(query)) &&
      (!category || a.category === category) &&
      (!level || a.level === level) &&
      (!license || a.license === license) &&
      a.stars >= Number(min),
  );
  filtered.sort((a, b) => {
    const delta =
      sort === "stars"
        ? a.stars - b.stars
        : sort === "level"
          ? levels.indexOf(a.level) - levels.indexOf(b.level)
          : String(a[sort]).localeCompare(String(b[sort]), "en");
    return (desc ? -delta : delta) || a.repo.localeCompare(b.repo, "en");
  });
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize)),
    page = Math.min(state.page, pages);
  function go(page: number) {
    update({ page });
    table.current?.focus({ preventScroll: true });
    table.current?.scrollIntoView({ block: "start" });
  }
  const filteredBy = !!(q || category || level || license || min);
  return (
    <Layout source={source} active="Directory">
      <section className="hero">
        <div>
          <h1>Open Personal Agents Census</h1>
          <p className="intro">
            A searchable directory of open-source personal AI agents.
          </p>
          <div className="counts">
            {levels.map((l) => (
              <button
                key={l}
                aria-pressed={level === l}
                onClick={() => update({ level: level === l ? "" : l })}
              >
                <strong>
                  {number(agents.filter((a) => a.level === l).length)}
                </strong>{" "}
                {l}
              </button>
            ))}
          </div>
        </div>
        <img src="/census.svg" width="440" height="208" alt="" />
      </section>
      <div className="filters" role="search" aria-label="Filter directory">
        <label className="control search">
          <Search size={18} />
          <input
            ref={search}
            type="search"
            aria-label="Search agents"
            aria-keyshortcuts="/"
            placeholder="Search agents, repos, or keywords…"
            value={q}
            onChange={(e) => update({ q: e.target.value })}
          />
          <kbd>/</kbd>
        </label>
        <Select
          label="Category"
          icon={Layers}
          value={category}
          options={Object.entries(categories).map(([key, [label]]) => [
            key,
            label,
          ])}
          onChange={(category) => update({ category })}
        />
        <Select
          label="License"
          icon={Scale}
          value={license}
          options={[...new Set(agents.map((a) => a.license))]
            .sort()
            .map((v) => [v, v])}
          onChange={(license) => update({ license })}
        />
        <label className={"control " + (min ? "selected" : "")}>
          <Star size={16} />
          <input
            aria-label="Minimum stars"
            type="number"
            min="0"
            placeholder="Min stars"
            value={min}
            onChange={(e) =>
              update({
                min: e.target.value
                  ? String(Math.max(0, Math.floor(Number(e.target.value))))
                  : "",
              })
            }
          />
        </label>
        <Select
          label="Level"
          icon={ShieldCheck}
          value={level}
          options={levels.map((l) => [l, l])}
          onChange={(level) => update({ level })}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3 my-4 text-[13px] text-secondary">
        <span role="status">
          {number(filtered.length)} {filtered.length === 1 ? "agent" : "agents"}
        </span>
        {filteredBy && (
          <button
            className="text-primary inline-flex items-center gap-1"
            onClick={() => update(defaults)}
          >
            <X size={14} />
            Clear filters
          </button>
        )}
        <div className="ml-auto flex items-center gap-3">
          <button
            aria-pressed={comparing}
            className="inline-flex items-center gap-1.5 font-medium"
            onClick={() => {
              setComparing(!comparing);
              setPicked([]);
            }}
          >
            {comparing ? (
              <>
                <X size={14} />
                Cancel
              </>
            ) : (
              <>
                <Columns2 size={15} />
                Compare
              </>
            )}
          </button>
          {comparing &&
            (picked.length ? (
              <a className="text-primary font-medium" href={compareUrl(picked)}>
                Compare ({picked.length}/4)
              </a>
            ) : (
              <span role="status">Select up to 4</span>
            ))}
        </div>
        <label className="relative inline-flex items-center gap-1 lg:hidden">
          <ListFilter size={15} />
          {columns[sort]} {desc ? "↓" : "↑"}
          <select
            aria-label="Sort by"
            className="absolute inset-0 opacity-0 w-full"
            value={sort + Number(desc)}
            onChange={(e) =>
              update({
                sort: e.target.value.slice(0, -1) as Key,
                desc: e.target.value.endsWith("1"),
              })
            }
          >
            {keys.flatMap((k) =>
              [0, 1].map((d) => (
                <option key={k + d} value={k + d}>
                  {columns[k]} {d ? "descending" : "ascending"}
                </option>
              )),
            )}
          </select>
        </label>
      </div>
      <div className="table-frame">
        <table
          aria-label="Agent directory"
          ref={table}
          tabIndex={-1}
          className="directory"
        >
          <thead>
            <tr>
              {keys.map((k) => {
                const Icon =
                  k === sort ? (desc ? ArrowDown : ArrowUp) : ArrowUpDown;
                return (
                  <th
                    key={k}
                    className={k}
                    scope="col"
                    aria-sort={
                      sort === k
                        ? desc
                          ? "descending"
                          : "ascending"
                        : undefined
                    }
                  >
                    <button
                      className="flex items-center gap-1.5"
                      onClick={() =>
                        update({
                          sort: k,
                          desc:
                            sort === k
                              ? !desc
                              : k === "stars" || k === "last_push",
                        })
                      }
                    >
                      {columns[k]}{" "}
                      <Icon
                        size={14}
                        className={
                          k === sort ? "text-primary" : "text-secondary/60"
                        }
                      />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {filtered.slice((page - 1) * pageSize, page * pageSize).map((a) => (
              <tr key={a.repo}>
                <td className="name">
                  <div className="flex gap-3 items-center">
                    {comparing && (
                      <input
                        className="size-4 shrink-0 accent-primary"
                        type="checkbox"
                        aria-label={"Compare " + a.repo}
                        checked={picked.includes(a.repo)}
                        disabled={
                          picked.length === 4 && !picked.includes(a.repo)
                        }
                        onChange={(e) =>
                          setPicked(
                            e.target.checked
                              ? [...picked, a.repo]
                              : picked.filter((r) => r !== a.repo),
                          )
                        }
                      />
                    )}
                    <div className="min-w-0">
                      <a
                        href={url(a)}
                        aria-label={a.name + " · " + a.repo}
                        className="block truncate font-semibold"
                        title={a.repo}
                      >
                        {a.name}
                      </a>
                      <span
                        className="block truncate text-secondary text-[13px] mt-0.5"
                        title={a.description}
                      >
                        {a.description}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="category">
                  <CategoryLabel value={a.category} />
                </td>
                <td className="stars">
                  <span className="inline-flex items-center gap-2">
                    <Star size={15} className="text-secondary" />
                    {number(a.stars)}
                  </span>
                </td>
                <td className="license">{a.license}</td>
                <td className="last_push">{date(a.last_push)}</td>
                <td className="level">
                  <Badge level={a.level} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && (
          <div className="text-center py-12 border-t">
            <p className="mb-4">No agents match these filters.</p>
            <Button onClick={() => update(defaults)}>Clear filters</Button>
          </div>
        )}
      </div>
      <div className="mt-5 flex items-center gap-2 text-secondary text-[13px]">
        <span className="mr-auto">
          Page {page} of {pages}
        </span>
        <Button disabled={page <= 1} onClick={() => go(page - 1)}>
          <ChevronLeft size={14} />
          Previous
        </Button>
        <Button disabled={page >= pages} onClick={() => go(page + 1)}>
          Next
          <ChevronRight size={14} />
        </Button>
      </div>
    </Layout>
  );
}
