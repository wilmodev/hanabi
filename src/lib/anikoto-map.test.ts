import { test } from "node:test";
import assert from "node:assert/strict";
import {
  authorizeCron,
  buildAnikotoMap,
  crawlAnikotoMap,
  evaluateCrawl,
  parseRecentAnimePage,
  validateMap,
} from "./anikoto-map.ts";

const page = (data: unknown[], totalPages = 1, total = data.length) => ({
  ok: true,
  data,
  pagination: { page: 1, per_page: 100, total, total_pages: totalPages },
});

test("parseRecentAnimePage keeps valid rows and reads pagination", () => {
  const out = parseRecentAnimePage(
    page([{ id: 8320, ani_id: "198749", title: "The Outcast 6" }], 112, 11193),
  );
  assert.deepEqual(out.rows, [{ id: 8320, aniId: 198749, title: "The Outcast 6" }]);
  assert.equal(out.totalPages, 112);
  assert.equal(out.total, 11193);
});

test("parseRecentAnimePage skips rows with an empty, non-numeric or non-positive ani_id or a bad id", () => {
  const out = parseRecentAnimePage(
    page([
      { id: 1, ani_id: "", title: "a" },
      { id: 2, ani_id: null, title: "b" },
      { id: 3, ani_id: "abc", title: "c" },
      { id: 4, ani_id: "0", title: "d" },
      { id: 5, ani_id: "12x", title: "e" },
      { id: 0, ani_id: "10", title: "f" },
      { id: "7", ani_id: "10", title: "g" },
      null,
      { id: 9, ani_id: "42", title: "ok" },
      { id: 10, ani_id: 43 },
    ]),
  );
  assert.deepEqual(out.rows, [
    { id: 9, aniId: 42, title: "ok" },
    { id: 10, aniId: 43, title: "" },
  ]);
});

test("parseRecentAnimePage throws on a malformed body", () => {
  assert.throws(() => parseRecentAnimePage(null));
  assert.throws(() => parseRecentAnimePage({ data: [] }));
  assert.throws(() => parseRecentAnimePage({ data: [], pagination: { total_pages: 0 } }));
  assert.throws(() => parseRecentAnimePage({ pagination: { total_pages: 1 } }));
});

test("buildAnikotoMap applies the duplicate rule: regular over uncensored, then lowest id", () => {
  const map = buildAnikotoMap([
    { id: 5, aniId: 1, title: "Show (Uncensored)" },
    { id: 9, aniId: 1, title: "Show" },
    { id: 7, aniId: 1, title: "Show" },
    { id: 3, aniId: 2, title: "Other [UNCENSORED]" },
    { id: 4, aniId: 3, title: "Third" },
  ]);
  assert.deepEqual(map, { "1": 7, "2": 3, "3": 4 });
});

test("validateMap enforces the minimum entry count", () => {
  assert.deepEqual(validateMap({ "1": 1, "2": 2 }, 2), { ok: true });
  const bad = validateMap({ "1": 1 }, 2);
  assert.equal(bad.ok, false);
  assert.match(bad.ok ? "" : bad.reason, /1.*2/);
  assert.equal(validateMap({}, 0).ok, false);
});

test("evaluateCrawl accepts a complete crawl", () => {
  const rows = Array.from({ length: 6000 }, (_, i) => ({ id: i + 1, aniId: i + 1, title: "t" }));
  const out = evaluateCrawl({ rows, total: 6200, pages: 62 });
  assert.equal(out.ok, true);
  assert.equal(out.ok && Object.keys(out.map).length, 6000);
});

test("evaluateCrawl rejects too few entries and crawls well under pagination.total", () => {
  const few = Array.from({ length: 100 }, (_, i) => ({ id: i + 1, aniId: i + 1, title: "t" }));
  assert.equal(evaluateCrawl({ rows: few, total: 100, pages: 1 }).ok, false);
  const many = Array.from({ length: 6000 }, (_, i) => ({ id: i + 1, aniId: i + 1, title: "t" }));
  const out = evaluateCrawl({ rows: many, total: 11193, pages: 112 });
  assert.equal(out.ok, false);
});

test("authorizeCron decides on the bearer secret", () => {
  assert.equal(authorizeCron("Bearer s3cret", "s3cret"), "ok");
  assert.equal(authorizeCron("Bearer wrong", "s3cret"), "unauthorized");
  assert.equal(authorizeCron("Bearer s3cret-longer", "s3cret"), "unauthorized");
  assert.equal(authorizeCron("s3cret", "s3cret"), "unauthorized");
  assert.equal(authorizeCron(null, "s3cret"), "unauthorized");
  assert.equal(authorizeCron("Bearer s3cret", undefined), "misconfigured");
  assert.equal(authorizeCron("Bearer ", ""), "misconfigured");
  assert.equal(authorizeCron(null, undefined), "misconfigured");
});

function fakeApi(totalPages: number, failures: Record<number, Response[]> = {}) {
  const calls: string[] = [];
  const fetchFn = async (input: string | URL | Request) => {
    const url = new URL(String(input));
    calls.push(url.search);
    const n = Number(url.searchParams.get("page"));
    const queued = failures[n]?.shift();
    if (queued) return queued;
    return Response.json(
      page([{ id: n, ani_id: String(n * 10), title: `t${n}` }], totalPages, totalPages),
    );
  };
  return { calls, fetchFn: fetchFn as typeof fetch };
}

test("crawlAnikotoMap fetches every page sequentially at per_page=100 and paces requests", async () => {
  const { calls, fetchFn } = fakeApi(3);
  const sleeps: number[] = [];
  let clock = 0;
  const out = await crawlAnikotoMap({
    fetch: fetchFn,
    sleep: async (ms) => {
      sleeps.push(ms);
      clock += ms;
    },
    now: () => clock,
    minIntervalMs: 2100,
  });
  assert.deepEqual(calls, ["?page=1&per_page=100", "?page=2&per_page=100", "?page=3&per_page=100"]);
  assert.deepEqual(out.rows.map((r) => r.id), [1, 2, 3]);
  assert.equal(out.pages, 3);
  assert.deepEqual(sleeps, [2100, 2100]);
});

test("crawlAnikotoMap honors Retry-After on 429 and retries", async () => {
  const { calls, fetchFn } = fakeApi(2, {
    2: [new Response("slow down", { status: 429, headers: { "Retry-After": "7" } })],
  });
  const sleeps: number[] = [];
  const out = await crawlAnikotoMap({ fetch: fetchFn, sleep: async (ms) => void sleeps.push(ms), minIntervalMs: 0 });
  assert.equal(out.rows.length, 2);
  assert.equal(calls.length, 3);
  assert.ok(sleeps.includes(7000));
});

test("crawlAnikotoMap fails the whole crawl when a page keeps failing", async () => {
  const bad = () => new Response("boom", { status: 500 });
  const { fetchFn } = fakeApi(3, { 2: [bad(), bad(), bad(), bad(), bad(), bad()] });
  await assert.rejects(
    crawlAnikotoMap({ fetch: fetchFn, sleep: async () => {}, minIntervalMs: 0, maxRetries: 2 }),
    /page 2/,
  );
});

test("crawlAnikotoMap fails when a request throws every time", async () => {
  const fetchFn = (async () => {
    throw new Error("network down");
  }) as typeof fetch;
  await assert.rejects(
    crawlAnikotoMap({ fetch: fetchFn, sleep: async () => {}, minIntervalMs: 0, maxRetries: 1 }),
    /page 1/,
  );
});
