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
    const excluded = row.qualifies === "no";
    const level =
      !excluded && row.verified === true && row.qualifies === "yes"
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
      benchmarks: row.benchmarks
        .split(";")
        .map((x) => x.trim())
        .filter(Boolean),
      reason:
        row.verified && row.qualifies_reason !== "unknown"
          ? row.qualifies_reason
          : "",
    };
  });
  return { source, agents };
}
