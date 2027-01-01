import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "csv-parse/sync";

function statusLine(line = "") {
  const normalized = line
    .replace(/[*_`#>]/g, "")
    .trim()
    .replace(/^[- ]*(?:setup )?status\s*:\s*/i, "");
  return normalized
    .match(
      /^(DOES NOT QUALIFY|NOT SCRIPTABLE|UNTESTED|TESTED)(?:$|\s*[-–—:.(])/i,
    )?.[1]
    .toUpperCase();
}
export function setupReader(dir) {
  const files = new Map(
    (existsSync(dir) ? readdirSync(dir) : []).map((filename) => [
      filename.toLowerCase(),
      filename,
    ]),
  );
  const index = join(dir, "INDEX.csv");
  const statuses = new Map();
  if (existsSync(index)) {
    for (const row of parse(readFileSync(index, "utf8"), {
      columns: (keys) => keys.map((k) => k.trim().toLowerCase()),
      bom: true,
      skip_empty_lines: true,
    })) {
      const repo = row.repo || row.repository;
      if (repo) statuses.set(repo.toLowerCase(), row);
    }
  }
  return (repo) => {
    const entry = statuses.get(repo.toLowerCase());
    const filename = files.get(repo.toLowerCase().replace("/", "__") + ".md");
    if (!entry && !filename) return;
    const body = filename
      ? readFileSync(join(dir, filename), "utf8").trim()
      : "";
    const lines = body.split(/\r?\n/);
    const line = lines.find((l) => statusLine(l));
    const card = statusLine(line),
      indexed = statusLine(entry?.status);
    // Conflicting or missing metadata must never upgrade a card to Tested.
    const states = [card, indexed];
    const status = states.includes("DOES NOT QUALIFY")
      ? "DOES NOT QUALIFY"
      : states.includes("NOT SCRIPTABLE")
        ? "NOT SCRIPTABLE"
        : (!filename || card === "TESTED") && (!entry || indexed === "TESTED")
          ? "TESTED"
          : "UNTESTED";
    return {
      status,
      body,
      file: filename || "INDEX.csv",
      reason:
        entry?.reason ||
        lines
          .find((l) => /^\s*(?:\*\*)?reason:/i.test(l))
          ?.replace(/^[* ]*reason:[* ]*/i, "") ||
        line
          ?.split(/\s[-–—:]\s/)
          .slice(1)
          .join(" ") ||
        "",
    };
  };
}
