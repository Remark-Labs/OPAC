import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { preview } from "vite";
import { chromium } from "playwright-core";
import { loadData } from "./data.mjs";

const rules = JSON.parse(readFileSync("vercel.json", "utf8")).headers;
const headers = Object.fromEntries(
  rules
    .find((rule) => rule.source === "/(.*)")
    .headers.map(({ key, value }) => [key, value]),
);

test("appearance and search across page loads", async (t) => {
  const server = await preview({
    preview: { headers, host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  });
  t.after(() => browser.close());
  const page = await browser.newPage({
    baseURL: server.resolvedUrls.local[0],
    colorScheme: "light",
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const expectMode = async (mode) =>
    page.locator('html[data-theme="' + mode + '"]').waitFor();
  await page.goto("/");
  await expectMode("dark");
  await page.getByRole("radio", { name: "Dark" }).press("ArrowRight");
  await expectMode("light");
  await page.goto("/about/");
  await expectMode("light");
  await page.getByRole("radio", { name: "Light" }).press("ArrowRight");
  await page.emulateMedia({ colorScheme: "dark" });
  await expectMode("dark");
  await page.goto("/");
  assert.ok(await page.getByRole("radio", { name: "System" }).isChecked());
  await page.emulateMedia({ colorScheme: "light" });
  await expectMode("light");
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    const bounds = await page.locator(".home-field").boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width);
  }
  const agent = loadData().agents.find((a) => !a.excluded);
  const query = encodeURIComponent(agent.repo);
  const search = page.getByRole("combobox", { name: "Search agents" });
  await page.keyboard.press("/");
  assert.ok(await search.evaluate((el) => el === document.activeElement));
  await search.fill(agent.repo);
  await search.press("ArrowDown");
  assert.equal(
    await page
      .locator('[role="option"][aria-selected="true"] .badge')
      .innerText(),
    agent.level,
  );
  await search.press("Enter");
  await page.waitForURL("**/agents/" + agent.repo + "/");
  await page.goto("/");
  await search.fill(agent.repo);
  await search.press("Enter");
  await page.waitForURL("**/directory/?q=" + query);
  await page.waitForFunction(
    (repo) => document.querySelector('input[type="search"]').value === repo,
    agent.repo,
  );
  assert.ok(
    await page
      .locator('tbody a[href="/agents/' + agent.repo + '/"]')
      .isVisible(),
  );
  await page.goto("/?q=" + query);
  await page.waitForURL("**/directory/?q=" + query);
  assert.deepEqual(errors, []);
});

test("reference links, task lists and exclusion evidence work on narrow and wide screens", async (t) => {
  const server = await preview({
    preview: { headers, host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ baseURL: server.resolvedUrls.local[0] });
  page.setDefaultTimeout(5000);
  const { agents, summary } = loadData();
  const excluded = agents.filter((a) => a.excluded);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const checkWidth = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      page.url(),
    );
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/");
    await page.locator('a[href="/about/#labels"]').press("Enter");
    await page.waitForURL("**/about/#labels");
    assert.ok(await page.locator("#labels").isVisible());
    await checkWidth();
    await page.locator('footer a[href="/contribute/"]').press("Enter");
    await page.waitForURL("**/contribute/");
    for (const toggle of await page.locator("summary").all()) {
      await toggle.press("Enter");
      assert.ok(await toggle.evaluate((el) => el.parentElement.open));
      await checkWidth();
      await toggle.press("Space");
    }
    await page.locator('footer a[href="/exclusions/"]').press("Enter");
    await page.waitForURL("**/exclusions/");
    await checkWidth();
    const rows = page.locator(".exclusions > div");
    assert.equal(await rows.count(), excluded.length);
    for (const section of await page
      .locator("section:has(.exclusions)")
      .all()) {
      const count = await section.locator("dt").count();
      assert.ok(
        (await section.locator("h2").innerText()).includes(
          "(" + count.toLocaleString("en-US") + ")",
        ),
      );
    }
    if (summary.asOf)
      assert.equal(
        await page.locator("footer time").getAttribute("datetime"),
        summary.asOf,
      );
    if (excluded.length) {
      await rows.first().locator("dd a").press("Enter");
      await page.waitForURL("**/agents/**");
      const agent = excluded.find((a) =>
        page.url().endsWith("/" + a.repo + "/"),
      );
      assert.ok(agent);
      if (agent.readmeUrl)
        assert.equal(
          await page
            .getByText("README at reviewed revision")
            .getAttribute("href"),
          agent.readmeUrl,
        );
      await checkWidth();
    }
  }
  assert.deepEqual(errors, []);
});

test("every generated page loads only local assets under production security headers", async (t) => {
  const server = await preview({
    preview: { headers, host: "127.0.0.1", port: 0, open: false },
  });
  t.after(() => server.close());
  const baseURL = server.resolvedUrls.local[0];
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  });
  t.after(() => browser.close());
  const context = await browser.newContext({ baseURL });
  const errors = [];
  context.on("request", (r) => {
    if (new URL(r.url()).origin !== new URL(baseURL).origin)
      errors.push(r.url());
  });
  context.on("requestfailed", (r) => errors.push([r.url(), r.failure()]));
  context.on("response", (r) => {
    if (r.status() >= 400) errors.push([r.url(), r.status()]);
  });
  context.on("weberror", (e) => errors.push(e.error().message));
  context.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await context.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) =>
      console.error(
        location.pathname,
        event.violatedDirective,
        event.blockedURI,
      ),
    );
  });
  const paths = readdirSync("dist", { recursive: true })
    .filter((file) => /(^|\/)index\.html$/.test(file))
    .map((file) => "/" + file.slice(0, -"index.html".length));
  const { agents } = loadData();
  const byPath = new Map(agents.map((a) => ["/agents/" + a.repo + "/", a]));
  const count = paths.length;
  assert.ok(count >= agents.length + 6);
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      const page = await context.newPage();
      while (paths.length) {
        const path = paths.pop();
        // Chrome may start the favicon request after load. Let it finish
        // before reusing this tab so navigation cannot cancel the request.
        const response = await page.goto(path, { waitUntil: "networkidle" });
        assert.equal(response.status(), 200, path);
        assert.ok(headers["Content-Security-Policy"]);
        for (const [key, value] of Object.entries(headers))
          assert.equal(response.headers()[key.toLowerCase()], value, path);
        const result = await page.evaluate(async () => {
          await document.fonts.ready;
          const icon = new Image();
          icon.src = document.querySelector('link[rel~="icon"]').href;
          await Promise.all(
            [icon, ...document.images].map((img) => img.decode()),
          );
          return {
            theme: document.documentElement.dataset.theme,
            command: document.querySelector("[data-install] code")?.textContent,
            description: document.querySelector("article.details p.intro")
              ?.textContent,
            failedFonts: [...document.fonts].filter(
              (font) => font.status === "error",
            ).length,
          };
        });
        assert.equal(result.theme, "dark", path);
        assert.equal(result.failedFonts, 0, path);
        const agent = byPath.get(path);
        if (agent) {
          assert.equal(result.description, agent.description, path);
          assert.equal(
            result.command,
            agent.level === "Tested" ? undefined : agent.install?.text,
            path,
          );
        }
      }
      await page.close();
    }),
  );
  assert.deepEqual(errors, []);
  t.diagnostic("Loaded " + count + " pages with production headers");
});
