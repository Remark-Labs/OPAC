import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { loadData } from "./data.mjs";

const { agents, summary } = loadData();
let footer;
let pages = 0;
const included = agents.filter((a) => !a.excluded).map((a) => a.repo);
const targets = new Set();
function page(path) {
  const html = readFileSync("dist" + path + "index.html", "utf8");
  const appearance = html.match(
    /<script id="appearance" src="(\/assets\/appearance-[a-f0-9]{16}\.js)"><\/script>/,
  );
  assert.ok(appearance, path);
  assert.equal(
    readFileSync("dist" + appearance[1], "utf8"),
    readFileSync("src/appearance.js", "utf8"),
    path,
  );
  for (const [, attrs, body] of html.matchAll(
    /<script([^>]*)>(.*?)<\/script>/gs,
  )) {
    if (attrs === ' type="application/json" id="data"') {
      assert.ok(!body.includes("<"), path);
      JSON.parse(body);
    } else {
      assert.equal(body, "", path);
      assert.match(attrs, / src="\/assets\/[\w.-]+\.js"$/, path);
    }
  }
  assert.doesNotMatch(html, /<style\b|<[^>]+\s(?:style|on\w+)=/i, path);
  assert.match(html, /<main id="main"/, path);
  assert.match(html, /<h1[ >]/, path);
  pages++;
  const current = html.match(/<footer .*?<\/footer>/s)?.[0];
  assert.ok(current, path);
  footer ??= current;
  assert.equal(current, footer, "Inconsistent footer on " + path);
  assert.ok(!html.includes("Invalid Date"), path);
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
  assert.deepEqual(payload.summary, summary);
  if (path === "/") assert.ok(html.includes('href="/about/#labels"'));
  assert.deepEqual(
    payload.agents.map((a) => a.repo),
    included,
    path,
  );
  for (const a of payload.agents) {
    assert.ok(
      !(
        "install" in a ||
        "install_command" in a ||
        "uninstall_command" in a ||
        a.setup?.body
      ),
      a.repo,
    );
  }
}
const about = page("/about/");
assert.ok(about.includes('id="labels"'));
if (summary.asOf) {
  const time = 'dateTime="' + summary.asOf + '"';
  assert.ok(footer.includes(time));
  assert.ok(about.split("<footer")[0].includes(time));
}
for (const target of [
  "/about/",
  "/exclusions/",
  "/contribute/",
  "https://github.com/Remark-Labs/OPAC",
  "https://raw.githubusercontent.com/Remark-Labs/OPAC/main/" + summary.source,
])
  assert.ok(footer.includes('href="' + target + '"'), target);
const footerText = footer.replace(/<[^>]+>/g, "");
for (const [level, count] of Object.entries(summary.totals))
  assert.ok(
    footerText.includes(count.toLocaleString("en-US") + " " + level),
    level,
  );
const contribute = page("/contribute/");
const taskLists = [...contribute.matchAll(/<details .*?<\/details>/gs)].map(
  (match) => match[0],
);
const tasks = [
  (a) => a.unsure,
  (a) => a.license === "Unconfirmed",
  (a) => a.unknownHeadless,
  (a) => a.missingUninstall,
];
assert.equal(taskLists.length, tasks.length);
for (const [i, matches] of tasks.entries()) {
  const expected = agents
    .filter((a) => !a.excluded && matches(a))
    .map((a) => a.repo);
  const actual = [...taskLists[i].matchAll(/href="\/agents\/([^"]+)\/"/g)].map(
    (match) => match[1],
  );
  assert.deepEqual(actual, expected);
  assert.ok(
    taskLists[i]
      .replace(/<[^>]+>/g, "")
      .includes("(" + expected.length.toLocaleString("en-US") + ")"),
  );
}
const exclusions = page("/exclusions/");
for (const a of agents) {
  const path = "/agents/" + a.repo + "/";
  const html = page(path);
  assert.equal(exclusions.includes('href="' + path + '"'), a.excluded, path);
  assert.ok(html.includes('href="https://github.com/' + a.repo + '"'), path);
  assert.ok(html.includes('class="badge ' + a.level + '"'), path);
  assert.equal(html.match(/<script/g)?.length, 1, path);
  const install = a.level !== "Tested" && a.install;
  assert.equal(html.includes('data-install=""'), !!install, path);
  if (install) {
    assert.ok(html.includes('href="' + install.url + '"'), path);
    assert.ok(
      html.includes(
        "Copied from this project&#x27;s documentation. OPAC has not run it. Read the project&#x27;s own instructions before running anything.",
      ),
      path,
    );
    assert.equal(
      html.includes("This command downloads and runs a script in one step."),
      install.remote,
      path,
    );
    assert.doesNotMatch(html, /<button\b/i, path);
  }
  if (a.readmeUrl) assert.ok(html.includes('href="' + a.readmeUrl + '"'), path);
  else assert.ok(html.includes("No README revision is recorded."), path);
  if (a.excluded)
    assert.ok(
      exclusions.includes('href="https://github.com/' + a.repo + '"'),
      path,
    );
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
  pages,
  "pages and",
  targets.size,
  "local link and asset targets",
);
