// Copies only production static assets into dist_pages/ for safe Cloudflare Pages deployment.
// Excludes node_modules/, tests/, tools/, src/, docs/, and git metadata.
import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "dist_pages");

const FILES = [
  "index.html",
  "_headers",
  "LICENSE",
  "NOTICE",
  "agent-manifest.json",
  "agent-mcp.json",
  "links.json",
  "money_supervisor.hocon",
  "money_supervisor.network.json",
  "site.js",
  "site-actions.js",
];

const DIRS = [
  ".well-known",
  "bridge",
  "dist",
  "js",
  "runtime",
];

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

for (const file of FILES) {
  await cp(path.join(ROOT, file), path.join(OUT, file));
}

for (const dir of DIRS) {
  await cp(path.join(ROOT, dir), path.join(OUT, dir), { recursive: true });
}

console.log(`Prepared clean Cloudflare Pages static bundle at ${OUT}`);
