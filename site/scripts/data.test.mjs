import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { loadData, visibleLevelTotals } from "./data.mjs";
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
  const totals = { Listed: 100, Verified: 100, Tested: 100 };
  const agents = Object.keys(totals).flatMap((level) =>
    Array.from({ length: 100 }, () => ({ level })),
  );
  assert.deepEqual(visibleLevelTotals(agents), totals);
  for (const level of Object.keys(totals)) {
    const agent = agents.find((a) => a.level === level);
    agent.excluded = true;
    assert.equal(visibleLevelTotals(agents), null);
    agent.excluded = false;
  }
  assert.equal(
    visibleLevelTotals(agents.filter((a) => a.level !== "Tested")),
    null,
  );
  assert.deepEqual(visibleLevelTotals([...agents, { level: "Listed" }]), {
    ...totals,
    Listed: 101,
  });
});
