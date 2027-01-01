import { setupReader } from "./setups.mjs";
import {
  evidenceLink,
  exclusionGroup,
  firstSentence,
  known,
  reviewedLicense,
} from "./reviews.mjs";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "csv-parse/sync";
const read = (path) => readFileSync(path, "utf8");
const csv = (path) =>
  parse(read(path), { columns: true, bom: true, skip_empty_lines: true });

// Preserve line boundaries, expose controls, bidi overrides and lookalikes.
export function visibleCommand(text) {
  return text.replace(
    /[^\x20-\x7e\n]/gu,
    (char) =>
      "[U+" +
      char.codePointAt(0).toString(16).toUpperCase().padStart(4, "0") +
      "]",
  );
}

function activity(row, review, date, days) {
  if ([true, "yes", "true"].includes(row.archived)) return "Archived";
  const committed = review?.committed_at?.slice(0, 10);
  if (committed && date && days) {
    const cutoff = new Date(date);
    cutoff.setUTCDate(cutoff.getUTCDate() - days);
    return committed < cutoff.toISOString().slice(0, 10) ? "Stale" : "Active";
  }
  const flag = row["live_" + days + "d"];
  if ([true, "yes", "true"].includes(flag)) return "Active";
  return [false, "no", "false"].includes(flag) ? "Stale" : "Unknown";
}

export function loadData(root = "..") {
  const path = (name) => join(root, name);
  const source = existsSync(path("data/agents.json"))
    ? "data/agents.json"
    : "data/agents.csv";
  const rows = source.endsWith(".json")
    ? JSON.parse(read(path(source)))
    : csv(path(source));
  const reviewsFile = path("data/reviews.json");
  const records = existsSync(reviewsFile) ? JSON.parse(read(reviewsFile)) : [];
  // The original snapshot was keyed by repository. Current snapshots keep
  // the same permanent ID across renames and use the current repo for URLs.
  const reviews = new Map(
    Array.isArray(records)
      ? records.map((review) => [review.id.toLowerCase(), review])
      : Object.entries(records).map(([repo, review]) => [
          repo.toLowerCase(),
          review,
        ]),
  );
  const readSetup = setupReader(path("setups"));
  const seen = new Set();
  // The activity window is part of the census field name.
  const days =
    Number(
      Object.keys(rows[0] ?? {})
        .join(" ")
        .match(/\blive_(\d+)d\b/)?.[1],
    ) || null;
  const agents = rows.map((row) => {
    const { name, repo, description, language, last_push } = row;
    if (
      !/^[\w.-]+\/[\w.-]+$/.test(repo) ||
      repo.split("/").some((s) => /^\.+$/.test(s)) ||
      seen.has(repo.toLowerCase())
    )
      throw Error("Invalid or repeated repository " + repo);
    seen.add(repo.toLowerCase());
    const review = reviews.get((row.id ?? repo).toLowerCase());
    const setup = readSetup(repo);
    const reviewed = !!review || row.verified === true;
    const qualifies = review?.qualifies ?? row.qualifies ?? "unsure";
    const excluded = qualifies === "no" || setup?.status === "DOES NOT QUALIFY";
    const level =
      !excluded && setup?.status === "TESTED"
        ? "Tested"
        : !excluded && reviewed && qualifies === "yes"
          ? "Verified"
          : "Listed";
    const reviewedAt = known(review?.verified_at) || known(row.verified_at);
    const reviewReason =
      known(review?.qualifies_reason) || known(row.qualifies_reason);
    const reason =
      excluded && qualifies !== "no"
        ? setup.reason || ""
        : reviewReason || setup?.reason || "";
    const readmeUrl =
      review &&
      evidenceLink(
        repo,
        review.readme_commit,
        known(review.readme_path) || "README.md",
      );
    const installUrl =
      review &&
      evidenceLink(
        repo,
        review.readme_commit,
        known(review.install_source) ||
          known(review.readme_path) ||
          "README.md",
      );
    const install =
      installUrl &&
      known(review.install_command) &&
      review.install_command === row.install_command &&
      typeof row.install_remote_execution === "boolean"
        ? {
            text: visibleCommand(review.install_command),
            remote: row.install_remote_execution,
            url:
              installUrl +
              (review.install_lines?.length
                ? "#L" + review.install_lines[0]
                : ""),
          }
        : undefined;
    const licenseUrl =
      review?.license_path &&
      evidenceLink(repo, review.readme_commit, review.license_path);
    return {
      name,
      repo,
      category: known(review?.reviewed_category) || row.category,
      description: description.trim(),
      language,
      last_push,
      stars: Number(row.stars),
      license: reviewedLicense(row, review),
      level,
      activity: activity(row, review, reviewedAt, days),
      excluded,
      setup: setup && { ...setup, body: visibleCommand(setup.body) },
      install,
      reviewed,
      reviewedAt,
      readmeUrl,
      licenseUrl,
      reason,
      exclusion: excluded
        ? { group: exclusionGroup(reason), sentence: firstSentence(reason) }
        : undefined,
      unsure: qualifies === "unsure",
      unknownHeadless: !known(review?.headless ?? row.headless),
      missingUninstall: !known(
        review?.uninstall_command ?? row.uninstall_command,
      ),
      channels: (review?.channels ?? row.channels)?.filter(known),
      access: (review?.access_requested ?? row.access_requested)?.filter(known),
      benchmarks: row.benchmarks
        .split(";")
        .map((x) => x.trim())
        .filter(Boolean),
    };
  });
  const included = agents.filter((a) => !a.excluded);
  const categoryTotals = {};
  for (const a of included)
    categoryTotals[a.category] = (categoryTotals[a.category] ?? 0) + 1;
  const summary = {
    source,
    days,
    asOf:
      agents
        .map((a) => a.reviewedAt)
        .filter(Boolean)
        .sort()
        .at(-1) || null,
    totals: levelCounts(agents),
    count: included.length,
    compareLimit: Math.min(4, included.length),
    categoryTotals,
  };
  return { agents, summary, levelTotals: visibleLevelTotals(summary.totals) };
}

export function levelCounts(agents) {
  const totals = { Listed: 0, Verified: 0, Tested: 0 };
  for (const agent of agents) if (!agent.excluded) totals[agent.level]++;
  return totals;
}
export function visibleLevelTotals(totals) {
  return Object.values(totals).every((count) => count >= 100) ? totals : null;
}
