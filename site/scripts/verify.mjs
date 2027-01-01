import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { loadData } from "./data.mjs";

const { agents, source } = loadData();
const included = agents.filter((a) => !a.excluded).map((a) => a.repo);
const targets = new Set();
function page(path) {
  const html = readFileSync("dist" + path + "index.html", "utf8");
  assert.ok(html.includes('<script id="appearance">'), path);
  assert.match(html, /<main id="main"/, path);
  assert.match(html, /<h1[ >]/, path);
  for (const [, target] of html.matchAll(/(?:href|src)="(\/[^"?#]*)/g))
    targets.add(target);
  return html;
}
for (const path of ["/", "/directory/", "/compare/"]) {
  const html = page(path);
  if (path === "/") {
    assert.ok(!html.includes("<table"), "Keep the directory off the homepage");
    assert.ok(
      html.includes('action="/directory/"'),
      "Homepage must submit to the directory",
    );
  }
  if (path === "/directory/") assert.ok(html.includes("<table"), path);
  const payload = JSON.parse(
    html.match(
      /<script type="application\/json" id="data">([^<]+)<\/script>/,
    )[1],
  );
  assert.equal(payload.source, source);
  assert.deepEqual(
    payload.agents.map((a) => a.repo),
    included,
    path,
  );
  for (const a of payload.agents) {
    assert.ok(
      !("install_command" in a || "uninstall_command" in a || a.setup?.body),
      a.repo,
    );
  }
}
page("/about/");
const exclusions = page("/exclusions/");
for (const a of agents) {
  const path = "/agents/" + a.repo + "/";
  const html = page(path);
  assert.equal(exclusions.includes('href="' + path + '"'), a.excluded, path);
  assert.ok(html.includes('href="https://github.com/' + a.repo + '"'), path);
  assert.ok(html.includes('class="badge ' + a.level + '"'), path);
  assert.equal(html.match(/<script/g)?.length, 1, path);
  if (a.setup && a.level !== "Tested")
    assert.ok(html.includes("Unverified steps"), path);
  if (a.level === "Tested") assert.equal(a.setup?.status, "TESTED", path);
}
for (const target of targets) {
  assert.ok(
    existsSync("dist" + target + (target.endsWith("/") ? "index.html" : "")),
    "Broken local URL " + target,
  );
}
console.log(
  "Verified",
  agents.length + 5,
  "pages and",
  targets.size,
  "local link and asset targets",
);
