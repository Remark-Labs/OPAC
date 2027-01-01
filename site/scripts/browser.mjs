import test from "node:test";
import assert from "node:assert/strict";
import { preview } from "vite";
import { chromium } from "playwright-core";
import { loadData } from "./data.mjs";

test("appearance and search across page loads", async (t) => {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, open: false },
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
