import type { ReactNode } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  Box,
  Brain,
  Cpu,
  MessageSquare,
  Monitor,
  Moon,
  Sun,
  MousePointer2,
  Smartphone,
  SquareTerminal,
  FlaskConical,
} from "lucide-react";
export const root = "https://github.com/Remark-Labs/OPAC";
export const levels = ["Listed", "Verified", "Tested"] as const;
export type Level = (typeof levels)[number];
export const categories = {
  desktop: ["Desktop", Monitor],
  "own-computer": ["Own computer", Box],
  "computer-use": ["Computer use", MousePointer2],
  messaging: ["Messaging", MessageSquare],
  harness: ["Harness", SquareTerminal],
  phone: ["Phone", Smartphone],
  "second-brain": ["Second brain", Brain],
} as const;
export type Category = keyof typeof categories;
export interface Agent {
  name: string;
  repo: string;
  category: Category;
  stars: number;
  description: string;
  language: string;
  license: string;
  last_push: string;
  level: Level;
  activity: string;
  benchmarks: string[];
  excluded: boolean;
  reason: string;
  reviewed: boolean;
  reviewedAt?: string;
  readmeUrl?: string;
  licenseUrl?: string;
  exclusion?: { group: string; sentence: string };
  unsure?: boolean;
  unknownHeadless?: boolean;
  missingUninstall?: boolean;
  channels?: string[];
  access?: string[];
  install?: { text: string; remote: boolean; url: string };
  setup?: { status: string; body?: string; file: string };
}
export type Summary = {
  source: string;
  asOf: string | null;
  days: number | null;
  totals: Record<Level, number>;
  count: number;
  compareLimit: number;
  categoryTotals: Partial<Record<Category, number>>;
};
export type Data = {
  agents: Agent[];
  summary: Summary;
  levelTotals: Record<Level, number> | null;
};
export const number = (n: number) => n.toLocaleString("en-US");
export const date = (iso: string) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
export const url = (a: Agent) => "/agents/" + a.repo + "/";
export function CategoryLabel({ value }: { value: Category }) {
  const [label, Icon] = categories[value] ?? [value, Cpu];
  return (
    <span className="inline-flex items-center gap-2">
      <Icon size={16} className="text-secondary" />
      {label}
    </span>
  );
}
export function LevelIcon({ level }: { level: Level }) {
  return level === "Listed" ? (
    <span className="size-1.5 rounded-full bg-current mx-1" />
  ) : level === "Verified" ? (
    <BadgeCheck size={15} />
  ) : (
    <FlaskConical size={15} />
  );
}
export function Badge({ level }: { level: Level }) {
  return (
    <span className={"badge " + level}>
      <LevelIcon level={level} />
      {level}
    </span>
  );
}
function Appearance() {
  return (
    <fieldset className="appearance">
      <legend className="sr-only">Appearance</legend>
      {(
        [
          ["Dark", Moon],
          ["Light", Sun],
          ["System", Monitor],
        ] as const
      ).map(([label, Icon]) => (
        <label key={label} title={label}>
          <input
            className="sr-only"
            type="radio"
            name="appearance"
            value={label.toLowerCase()}
            aria-label={label}
          />
          <Icon size={16} aria-hidden="true" />
        </label>
      ))}
    </fieldset>
  );
}
export function Layout({
  children,
  summary,
  active,
}: {
  children: ReactNode;
  summary: Summary;
  active: string;
}) {
  const links = [
    ["/directory/", "Directory"],
    ["/compare/", "Compare"],
    ["/about/", "About"],
    ["/exclusions/", "Exclusions"],
  ];
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <header className="border-b">
        <div className="wrap mast">
          <a
            href="/"
            className="flex items-center gap-2 text-[22px] tracking-[-.045em] font-bold"
          >
            <img width="30" height="30" src="/mark.svg" alt="" />
            OPAC
          </a>
          <nav aria-label="Main">
            {links.map(([href, label]) => (
              <a
                key={href}
                href={href}
                aria-current={active === label ? "page" : undefined}
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 sm:gap-5">
            <Appearance />
            <a
              aria-label="GitHub"
              className="inline-flex items-center gap-2 font-medium"
              href={root}
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 16 16"
                fill="currentColor"
              >
                <path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38v-1.49c-2.23.48-2.7-.94-2.7-.94-.36-.93-.89-1.17-.89-1.17-.73-.49.05-.48.05-.48.8.06 1.22.83 1.22.83.71 1.23 1.87.87 2.33.67.07-.52.28-.87.51-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.22 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.74-3.66 3.94.29.25.54.73.54 1.48v2.18c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
              </svg>
              <span className="hidden sm:inline-flex items-center gap-1">
                GitHub <ArrowUpRight size={14} />
              </span>
            </a>
          </div>
        </div>
      </header>
      <main id="main" className="wrap">
        {children}
      </main>
      <footer className="wrap flex flex-wrap justify-between gap-4 py-7 mt-12 border-t text-secondary text-[13px]">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {summary.asOf ? (
              <span>
                Data as of{" "}
                <time dateTime={summary.asOf}>{date(summary.asOf)}</time>
              </span>
            ) : (
              <span>Data date unavailable</span>
            )}
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {levels.map((level) => (
                <a key={level} href={"/directory/?level=" + level}>
                  {number(summary.totals[level])} {level}
                </a>
              ))}
            </div>
          </div>
          <p>OPAC is a Remark Labs project.</p>
        </div>
        <div className="flex flex-wrap gap-x-3 sm:gap-x-5 gap-y-2 items-start">
          <a href="/about/">About</a>
          <a href="/exclusions/">Exclusions</a>
          <a href="/contribute/">Contribute</a>
          <a href={root}>GitHub</a>
          <a
            className="inline-flex gap-1 items-center"
            href={
              "https://raw.githubusercontent.com/Remark-Labs/OPAC/main/" +
              summary.source
            }
          >
            Raw data <ArrowUpRight size={14} />
          </a>
        </div>
      </footer>
    </>
  );
}
