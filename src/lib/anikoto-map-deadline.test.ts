import test from "node:test";
import assert from "node:assert/strict";
import { crawlAnikotoMap, CrawlDeadlineError } from "./anikoto-map.ts";

/** Fake clock + API: every request costs `latency` ms; `status` != 200 answers every page with that status. */
function harness(latency: number, status = 200, retryAfter?: string) {
  let clock = 0;
  const starts: number[] = [];
  const sleeps: Array<[number, number]> = [];
  const fetch = (async (url: string) => {
    const page = Number(new URL(url).searchParams.get("page"));
    starts.push(clock);
    clock += latency;
    if (status !== 200) return new Response("x", { status, headers: retryAfter ? { "Retry-After": retryAfter } : {} });
    return Response.json({
      pagination: { total_pages: 112, total: 11200 },
      data: Array.from({ length: 100 }, (_, i) => ({ id: (page - 1) * 100 + i + 1, ani_id: String((page - 1) * 100 + i + 1), title: "t" })),
    });
  }) as unknown as typeof globalThis.fetch;
  const opts = {
    fetch,
    now: () => clock,
    sleep: async (ms: number) => {
      sleeps.push([clock, ms]);
      clock += ms;
    },
    deadline: 270_000,
  };
  return { opts, starts, sleeps, end: () => clock };
}

for (const [name, latency, status, ra] of [
  ["slow 14 s", 14_000, 200, undefined],
  ["slow 3 s", 3_000, 200, undefined],
  ["429 Retry-After 120", 200, 429, "120"],
] as const) {
  test(`deadline (${name}): rejects, and no request or sleep crosses 270 s`, async () => {
    const h = harness(latency, status, ra);
    await assert.rejects(crawlAnikotoMap(h.opts), CrawlDeadlineError);
    assert.ok(h.starts.every((t) => t + 15_000 <= 270_000));
    assert.ok(h.sleeps.every(([t, ms]) => t + ms <= 270_000));
    assert.ok(h.end() <= 270_000);
  });
}

test("normal 112-page crawl plus re-read finishes before 240 s under the deadline", async () => {
  const h = harness(500);
  const crawl = await crawlAnikotoMap(h.opts);
  assert.equal(crawl.rows.length, 11200);
  assert.equal(h.starts.length, 113);
  assert.ok(h.end() < 240_000);
});
