import { setupReader } from "./setups.mjs";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "csv-parse/sync";
const read = (path) => readFileSync(path, "utf8");
const csv = (path) =>
  parse(read(path), { columns: true, bom: true, skip_empty_lines: true });
export function loadData(root = "..") {
  const path = (name) => join(root, name);
  const source = existsSync(path("data/agents.json"))
    ? "data/agents.json"
    : "data/agents.csv";
  const rows = source.endsWith(".json")
    ? JSON.parse(read(path(source)))
    : csv(path(source));
  const readSetup = setupReader(path("setups"));
  const seen = new Set();
  const agents = rows.map((row) => {
    const { name, repo, category, description, language, last_push } = row;
    if (
      !/^[\w.-]+\/[\w.-]+$/.test(repo) ||
      repo.split("/").some((s) => /^\.+$/.test(s)) ||
      seen.has(repo.toLowerCase())
    )
      throw Error("Invalid or repeated repository " + repo);
    seen.add(repo.toLowerCase());
    const setup = readSetup(repo);
    const excluded =
      row.qualifies === "no" || setup?.status === "DOES NOT QUALIFY";
    const level =
      !excluded && setup?.status === "TESTED"
        ? "Tested"
        : !excluded && row.verified === true && row.qualifies === "yes"
          ? "Verified"
          : "Listed";
    const activity = [true, "yes", "true"].includes(row.archived)
      ? "Archived"
      : [true, "yes", "true"].includes(row.live_90d)
        ? "Active"
        : "Stale";
    return {
      name,
      repo,
      category,
      description: description.trim(),
      language,
      last_push,
      stars: Number(row.stars),
      license:
        row.license === "CHECK" || !row.license ? "Unconfirmed" : row.license,
      level,
      activity,
      excluded,
      setup,
      reviewed: row.verified === true,
      reviewedAt: row.verified_at === "unknown" ? "" : row.verified_at,
      channels: row.channels?.filter((value) => value !== "unknown"),
      access: row.access_requested?.filter((value) => value !== "unknown"),
      benchmarks: row.benchmarks
        .split(";")
        .map((x) => x.trim())
        .filter(Boolean),
      reason:
        setup?.status === "DOES NOT QUALIFY"
          ? setup.reason
          : row.verified && row.qualifies_reason !== "unknown"
            ? row.qualifies_reason
            : "",
    };
  });
  return { source, agents, levelTotals: visibleLevelTotals(agents) };
}

export function visibleLevelTotals(agents) {
  const totals = { Listed: 0, Verified: 0, Tested: 0 };
  for (const agent of agents) {
    if (!agent.excluded) totals[agent.level]++;
  }
  return Object.values(totals).every((count) => count >= 100) ? totals : null;
}
