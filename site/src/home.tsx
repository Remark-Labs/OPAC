import { useEffect, useRef, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import {
  Badge,
  Layout,
  LevelIcon,
  categories,
  levels,
  number,
  url,
  type Data,
  type Agent,
  type Category,
} from "./shared";
import { matches, directoryPath, useSearchShortcut } from "./search";

function relevance(a: Agent, term: string) {
  const name = a.name.toLowerCase();
  if (name === term || a.repo.toLowerCase() === term) return 0;
  if (name.startsWith(term)) return 1;
  if (name.includes(term) || a.repo.toLowerCase().includes(term)) return 2;
  return 3;
}

function CensusSearch({ agents }: Pick<Data, "agents">) {
  const input = useSearchShortcut();
  const [query, setQuery] = useState("");
  const [show, setShow] = useState(false);
  const [active, setActive] = useState(-1);
  const list = useRef<HTMLUListElement>(null);
  const term = query.trim().toLowerCase();
  const open = show && !!term;
  const results = open ? agents.filter((a) => matches(a, term)) : [];
  const suggestions = results
    .sort(
      (a, b) => relevance(a, term) - relevance(b, term) || b.stars - a.stars,
    )
    .slice(0, 5);
  const directory =
    directoryPath + "?" + new URLSearchParams({ q: query.trim() });
  const destinations = [
    ...suggestions.map(url),
    results.length ? directory : directoryPath,
  ];
  function close() {
    setShow(false);
    setActive(-1);
  }
  useEffect(() => {
    if (active >= 0)
      list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);
  return (
    <form
      className="home-search"
      role="search"
      action={directoryPath}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <div className="home-field">
        <Search aria-hidden="true" size={23} />
        <input
          ref={input}
          name="q"
          type="search"
          placeholder="Search agents or repositories…"
          aria-label="Search agents"
          role="combobox"
          aria-keyshortcuts="/"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls="matches"
          aria-activedescendant={
            open && active >= 0 ? "match-" + active : undefined
          }
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShow(true);
            setActive(-1);
          }}
          onFocus={() => setShow(true)}
          onClick={() => {
            setShow(true);
            setActive(-1);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Enter" && open && active >= 0) {
              e.preventDefault();
              location.assign(destinations[active]);
              return;
            }
            if (e.key === "Escape" && open) {
              e.preventDefault();
              close();
            }
            if (open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
              e.preventDefault();
              setShow(true);
              const step = e.key === "ArrowDown" ? 1 : -1;
              const count = destinations.length;
              setActive(
                active < 0
                  ? step === 1
                    ? 0
                    : count - 1
                  : (active + step + count) % count,
              );
            }
          }}
        />
        {!query && <kbd>/</kbd>}
        <button type="submit" aria-label="Search directory">
          <ArrowRight size={21} />
        </button>
      </div>
      <span className="sr-only" role="status">
        {open ? number(results.length) + " matching agents" : ""}
      </span>
      <ul
        ref={list}
        className="suggestions"
        id="matches"
        role="listbox"
        aria-label="Search suggestions"
        hidden={!open}
        onMouseDown={(e) => e.preventDefault()}
      >
        {destinations.map((href, i) => {
          const agent = suggestions[i];
          return (
            <li
              role="option"
              key={href}
              id={"match-" + i}
              aria-selected={active === i}
              onClick={() => location.assign(href)}
            >
              {agent ? (
                <>
                  <div className="min-w-0">
                    <strong className="truncate block font-semibold">
                      {agent.name}
                    </strong>
                    <span className="block text-secondary truncate text-[13px]">
                      {agent.repo}
                    </span>
                  </div>
                  <Badge level={agent.level} />
                </>
              ) : (
                <>
                  <span className="truncate">
                    {results.length
                      ? "Search the directory for “" + query.trim() + "”"
                      : "No matches · Browse all agents"}
                  </span>
                  <ArrowRight size={17} />
                </>
              )}
            </li>
          );
        })}
      </ul>
    </form>
  );
}

export function Home({ agents, summary, levelTotals }: Data) {
  return (
    <Layout summary={summary} active="Home">
      <section className="landing">
        <img className="landing-art" src="/search-art.svg" alt="" />
        {levelTotals && (
          <div className="landing-totals">
            {levels.map((level) => (
              <a key={level} href={directoryPath + "?level=" + level}>
                <LevelIcon level={level} />
                <span>
                  <strong>{number(levelTotals[level])}</strong> {level}
                </span>
              </a>
            ))}
          </div>
        )}
        <h1>Open Personal Agents Census</h1>
        <p>
          Explore {number(summary.count)} open-source personal AI agents, what
          they do, and how to set them up.
        </p>
        <span className="text-secondary mt-2">
          Learn what{" "}
          <a
            className="text-primary hover:underline underline-offset-4"
            href="/about/#labels"
          >
            Listed, Verified and Tested
          </a>{" "}
          mean.
        </span>
        <CensusSearch agents={agents} />
        <div className="category-links">
          {(Object.keys(categories) as Category[]).map((key) => {
            const [name, Icon] = categories[key];
            return (
              <a key={key} href={directoryPath + "?category=" + key}>
                <Icon size={16} />
                {name}
                <span>{number(summary.categoryTotals[key] ?? 0)}</span>
              </a>
            );
          })}
        </div>
        <a className="browse" href={directoryPath}>
          Browse all agents <ArrowRight size={16} />
        </a>
      </section>
    </Layout>
  );
}
