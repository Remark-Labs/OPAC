import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { loadData } from "./data.mjs";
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
