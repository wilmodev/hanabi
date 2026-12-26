// Builds the committed seed data/anikoto-map.json from the live Anikoto API (~4 minutes: rate limit).
// Usage: npm run anikoto:map
import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { crawlAnikotoMap, evaluateCrawl } from "../src/lib/anikoto-map.ts";

const target = resolve(dirname(fileURLToPath(import.meta.url)), "../data/anikoto-map.json");

const started = Date.now();
const crawl = await crawlAnikotoMap();
const result = evaluateCrawl(crawl);
if (!result.ok) {
  console.error(`Refusing to write the seed: ${result.reason}`);
  process.exit(1);
}

// Sorted numerically so regenerating the seed gives a stable, reviewable diff.
const sorted = Object.fromEntries(
  Object.entries(result.map).sort(([a], [b]) => Number(a) - Number(b)),
);
await mkdir(dirname(target), { recursive: true });
await writeFile(`${target}.tmp`, JSON.stringify(sorted));
await rename(`${target}.tmp`, target);
console.log(
  `Wrote ${Object.keys(sorted).length} entries from ${crawl.pages} pages in ${Math.round((Date.now() - started) / 1000)}s -> ${target}`,
);
