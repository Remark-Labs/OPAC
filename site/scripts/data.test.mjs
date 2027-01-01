import test from "node:test";
import { reviewedLicense, evidenceLink, exclusionGroup } from "./reviews.mjs";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { loadData, levelCounts, visibleLevelTotals } from "./data.mjs";
function fixture(t) {
  const root = mkdtempSync("./.fixture-");
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(root + "/data");
  writeFileSync(
    root + "/data/agents.csv",
    'name,repo,category,stars,last_push,license,language,live_90d,benchmarks,description,review\r\na,x/a,desktop,10,2026-12-31,CHECK,Rust,yes,B; C,"a, b",round 1\r\n',
  );
  return root;
}
test("CSV alone retains descriptions and never implies verification", (t) => {
  const {
    agents: [a],
  } = loadData(fixture(t));
  assert.equal(a.description, "a, b");
  assert.equal(a.level, "Listed");
  assert.deepEqual(a.benchmarks, ["B", "C"]);
  assert.equal(a.license, "Unconfirmed");
});
test("JSON decisions require both review and qualification", (t) => {
  const root = fixture(t);
  const rows = ["yes", "no", "unsure", "yes"].map((qualifies, i) => ({
    repo: "x/a" + i,
    verified: i !== 3,
    qualifies,
    description: "Hi",
    benchmarks: "",
    install_command: "private",
  }));
  writeFileSync(root + "/data/agents.json", JSON.stringify(rows));
  const { agents } = loadData(root);
  assert.deepEqual(
    agents.map((a) => a.level),
    ["Verified", "Listed", "Listed", "Listed"],
  );
  assert.deepEqual(
    agents.map((a) => a.excluded),
    [false, true, false, false],
  );
  assert.ok(!JSON.stringify(agents).includes("private"));
});
test("setup parsing distinguishes untested cards, index conflicts and exclusions", (t) => {
  const root = fixture(t);
  mkdirSync(root + "/setups");
  const path = root + "/setups/x__a.md";
  const get = () => loadData(root).agents[0];
  writeFileSync(path, "**Status:** UNTESTED\n\nTESTED");
  assert.equal(get().level, "Listed");
  writeFileSync(path, "Status: TESTED\n");
  assert.equal(get().level, "Tested");
  writeFileSync(root + "/setups/INDEX.csv", "repo,status\nx/a,UNTESTED\n");
  assert.equal(get().level, "Listed");
  writeFileSync(path, "Status: NOT SCRIPTABLE");
  assert.equal(get().setup.status, "NOT SCRIPTABLE");
  writeFileSync(path, "Status: DOES NOT QUALIFY\nReason: A memory layer");
  assert.equal(get().excluded, true);
  assert.equal(get().reason, "A memory layer");
});
test("exclusions carry inline or indexed reasons", (t) => {
  const root = fixture(t);
  mkdirSync(root + "/setups");
  writeFileSync(
    root + "/setups/x__a.md",
    "Status: DOES NOT QUALIFY: A GUI for another agent",
  );
  assert.equal(loadData(root).agents[0].reason, "A GUI for another agent");
  writeFileSync(
    root + "/setups/INDEX.csv",
    "repo,status,reason\nX/A,DOES NOT QUALIFY,GUI only\n",
  );
  assert.equal(loadData(root).agents[0].reason, "GUI only");
});

test("level totals appear together only at 100 included agents per level", () => {
  const headlines = (agents) => visibleLevelTotals(levelCounts(agents));
  const totals = { Listed: 100, Verified: 100, Tested: 100 };
  const agents = Object.keys(totals).flatMap((level) =>
    Array.from({ length: 100 }, () => ({ level })),
  );
  assert.deepEqual(headlines(agents), totals);
  for (const level of Object.keys(totals)) {
    const agent = agents.find((a) => a.level === level);
    agent.excluded = true;
    assert.equal(headlines(agents), null);
    agent.excluded = false;
  }
  assert.equal(headlines(agents.filter((a) => a.level !== "Tested")), null);
  assert.deepEqual(headlines([...agents, { level: "Listed" }]), {
    ...totals,
    Listed: 101,
  });
});

test("review corrections, cutoff and snapshot use repository identity and UTC dates", (t) => {
  const root = fixture(t);
  const base = {
    name: "same",
    stars: 5,
    category: "desktop",
    license: "CHECK",
    description: "Agent",
    benchmarks: "",
    live_90d: "yes",
    verified_at: "unknown",
  };
  const rows = ["a", "b", "c"].map((name) => ({ ...base, repo: "X/" + name }));
  const sha = "a".repeat(64);
  const reviews = {
    "x/A": {
      qualifies: "yes",
      verified_at: "2027-01-01",
      committed_at: "2026-10-03T00:00:00Z",
      reviewed_category: "phone",
      readme_path: "docs/My README.md",
      readme_commit: sha,
      license_path: "LICENSE",
      evidence_notes: "License text identifies Apache-2.0. See documentation.",
      headless: "no",
      uninstall_command: "example",
    },
    "x/b": {
      qualifies: "no",
      verified_at: "2027-01-02",
      committed_at: "2026-10-03T23:59:59Z",
      reviewed_category: "unknown",
      qualifies_reason:
        "The latest branch tip predates the cutoff. Follow-up evidence.",
      readme_commit: "b".repeat(40),
    },
  };
  writeFileSync(root + "/data/agents.json", JSON.stringify(rows));
  writeFileSync(root + "/data/reviews.json", JSON.stringify(reviews));
  const {
    agents: [a, b, c],
    summary,
    levelTotals,
  } = loadData(root);
  assert.equal(levelTotals, null);
  assert.deepEqual(summary.totals, { Listed: 1, Verified: 1, Tested: 0 });
  assert.deepEqual(summary.categoryTotals, { desktop: 1, phone: 1 });
  assert.equal(summary.asOf, "2027-01-02");
  assert.equal(summary.count, 2);
  assert.equal(
    a.readmeUrl,
    "https://github.com/X/a/blob/" + sha + "/docs/My%20README.md",
  );
  assert.equal(a.licenseUrl, "https://github.com/X/a/blob/" + sha + "/LICENSE");
  assert.equal(a.license, "Apache-2.0");
  assert.equal(a.activity, "Active");
  assert.equal(a.unknownHeadless, false);
  assert.equal(a.missingUninstall, false);
  assert.equal(b.category, "desktop");
  assert.equal(b.activity, "Stale");
  assert.equal(b.exclusion.group, "No recent commit");
  assert.equal(
    b.exclusion.sentence,
    "The latest branch tip predates the cutoff.",
  );
  assert.ok(b.readmeUrl.endsWith("/README.md"));
  assert.equal(c.readmeUrl, undefined);
  assert.equal(c.reviewedAt, "");
  assert.ok(c.unsure && c.missingUninstall && c.unknownHeadless);
});

test("only project-wide license evidence resolves an unknown license", () => {
  const license = (notes) =>
    reviewedLicense(
      { license: "CHECK" },
      { evidence_notes: notes, license_path: "LICENSE" },
    );
  assert.equal(license("LICENSE contains the MIT grant."), "MIT");
  assert.equal(
    license("LICENSE separates MIT code from Google OAuth credentials."),
    "MIT",
  );
  assert.equal(license("README declares MIT. No separate file."), "MIT");
  assert.equal(
    license("License text identifies AGPL-3.0 option."),
    "AGPL-3.0 option",
  );
  assert.equal(license("The desktop client is MIT licensed."), "Unconfirmed");
  assert.equal(
    license("README declares MIT for the plugin only."),
    "Unconfirmed",
  );
  assert.equal(license(""), "Unconfirmed");
  assert.equal(license("Dual MIT or Apache-2.0."), "MIT or Apache-2.0");
  assert.equal(
    reviewedLicense({ license: "MIT" }, { reviewed_license: "ISC" }),
    "ISC",
  );
  assert.equal(evidenceLink("o/r", "main", "README.md"), undefined);
  assert.equal(evidenceLink("o/r", "a".repeat(40), "../README.md"), undefined);
});

test("group exclusions by the stated failure without double counting", () => {
  assert.equal(
    exclusionGroup(
      "Workspace with an MCP integration. It falls under the GUI exclusion.",
    ),
    "Interfaces and controls for other agents",
  );
  assert.equal(
    exclusionGroup(
      "The license limits commercial use. The latest branch tip predates the cutoff.",
    ),
    "Licensing or source availability",
  );
  assert.equal(
    exclusionGroup("A skill for other projects."),
    "Skills, memory and integrations",
  );
  assert.equal(exclusionGroup("Unclassified finding."), "Other exclusions");
});

test("the current review array follows permanent IDs through repository renames", (t) => {
  const root = fixture(t);
  const id = "original/name";
  const row = {
    id,
    repo: "New/Name",
    category: "desktop",
    description: "",
    benchmarks: "",
    license: "CHECK",
  };
  const review = {
    id,
    qualifies: "yes",
    verified_at: "2027-01-01",
    readme_commit: "f".repeat(40),
    reviewed_category: "messaging",
    evidence_notes: "README declares MIT.",
  };
  writeFileSync(root + "/data/agents.json", JSON.stringify([row]));
  writeFileSync(root + "/data/reviews.json", JSON.stringify([review]));
  const {
    agents: [a],
    summary,
  } = loadData(root);
  assert.equal(a.category, "messaging");
  assert.equal(a.license, "MIT");
  assert.equal(a.level, "Verified");
  assert.equal(
    a.readmeUrl,
    "https://github.com/New/Name/blob/" + review.readme_commit + "/README.md",
  );
  assert.equal(summary.asOf, review.verified_at);
});

test("install excerpts require pinned, matching evidence and expose disguised characters", (t) => {
  const root = fixture(t);
  const id = "owner/project";
  const command = "  echo <img>\t\u200B\u202E\u00A0\u0000\u{1F310}\nnext";
  const row = {
    id,
    repo: id,
    description: "<script>alert(1)</script>",
    benchmarks: "",
    install_command: command,
    install_remote_execution: true,
  };
  writeFileSync(root + "/data/agents.json", JSON.stringify([row]));
  const read = (commit, text = command) => {
    writeFileSync(
      root + "/data/reviews.json",
      JSON.stringify([
        {
          id,
          readme_commit: commit,
          install_source: "docs/Install here.md",
          install_lines: [5],
          install_command: text,
        },
      ]),
    );
    return loadData(root).agents[0];
  };
  const sha = "a".repeat(40);
  assert.equal(read("main").install, undefined);
  assert.equal(read(sha, "changed").install, undefined);
  assert.deepEqual(read(sha).install, {
    text: "  echo <img>[U+0009][U+200B][U+202E][U+00A0][U+0000][U+1F310]\nnext",
    remote: true,
    url:
      "https://github.com/owner/project/blob/" +
      sha +
      "/docs/Install%20here.md#L5",
  });
});
