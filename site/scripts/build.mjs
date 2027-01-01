import { illustration, searchArt } from "./art.mjs";
import { createHash } from "node:crypto";
import { build } from "vite";
import tailwind from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { loadData } from "./data.mjs";

const data = loadData();
const appearance = readFileSync("src/appearance.js", "utf8");
await build({
  plugins: [react(), tailwind()],
  build: {
    manifest: true,
    assetsInlineLimit: 0,
    rollupOptions: { input: "src/client.tsx" },
  },
});
const appearanceFile =
  "/assets/appearance-" +
  createHash("sha256").update(appearance).digest("hex").slice(0, 16) +
  ".js";
writeFileSync("dist" + appearanceFile, appearance);
writeFileSync("dist/census.svg", illustration());
writeFileSync("dist/search-art.svg", searchArt());
const manifest = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8"));
const entry = manifest["src/client.tsx"];
await build({
  plugins: [react()],
  build: { ssr: "src/server.tsx", outDir: ".ssr", copyPublicDir: false },
});
const { generate } = await import("../.ssr/server.js");
generate(data, ({ path, title, html, props }) => {
  const dir = "dist" + path;
  mkdirSync(dir, { recursive: true });
  const scripts = props
    ? `<script type="application/json" id="data">${JSON.stringify(props).replaceAll("<", "\\u003c")}</script><script type="module" src="/${entry.file}"></script>`
    : "";
  writeFileSync(
    dir + "index.html",
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><script id="appearance" src="${appearanceFile}"></script><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title.replaceAll("&", "&amp;").replaceAll("<", "&lt;")} · OPAC</title><meta name="description" content="Explore open-source personal AI agents, their capabilities, evidence and setup status in the Open Personal Agents Census."><link rel="icon" href="/mark.svg">${entry.css.map((file) => `<link rel="stylesheet" href="/${file}">`).join("")}</head><body><div id="root">${html}</div>${scripts}</body></html>`,
  );
});
console.log(
  "Built census from",
  data.summary.source,
  data.agents.length,
  "records",
);
