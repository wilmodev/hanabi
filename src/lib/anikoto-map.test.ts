import { test } from "node:test";
import assert from "node:assert/strict";
import {
  authorizeCron,
  buildAnikotoMap,
  CrawlDeadlineError,
  CrawlPageError,
  classifyCrawlError,
  crawlAnikotoMap,
  evaluateCrawl,
  rebuildFailureResponse,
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
  assert.deepEqual(calls, ["?page=1&per_page=100", "?page=2&per_page=100", "?page=3&per_page=100", "?page=1&per_page=100"]);
  assert.deepEqual(out.rows.map((r) => r.id), [1, 2, 3]);
  assert.equal(out.pages, 3);
  assert.deepEqual(sleeps, [2100, 2100, 2100]); // includes the 1 re-read of page 1
});

test("crawlAnikotoMap honors Retry-After on 429 and retries", async () => {
  const { calls, fetchFn } = fakeApi(2, {
    2: [new Response("slow down", { status: 429, headers: { "Retry-After": "7" } })],
  });
  const sleeps: number[] = [];
  const out = await crawlAnikotoMap({ fetch: fetchFn, sleep: async (ms) => void sleeps.push(ms), minIntervalMs: 0 });
  assert.equal(out.rows.length, 2);
  assert.equal(calls.length, 4); // page 1, page 2 (429), page 2 retry, page 1 re-read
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

const seqRows = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i + 1, aniId: i + 1, title: "t" }));
test("evaluateCrawl boundary at total=11193 (needs 10074 rows)", () => {
  assert.equal(evaluateCrawl({ rows: seqRows(10073), total: 11193, pages: 112 }).ok, false);
  assert.equal(evaluateCrawl({ rows: seqRows(10074), total: 11193, pages: 112 }).ok, true);
});
test("evaluateCrawl rejects an empty crawl even when total is 0", () => {
  const p = parseRecentAnimePage({ data: [], pagination: { total_pages: 1, total: 0 } });
  assert.equal(evaluateCrawl({ rows: p.rows, total: p.total, pages: 1 }).ok, false);
});
test("crawlAnikotoMap rejects when later pages keep returning 429", async () => {
  const f = (async (u: string) => {
    const pg = Number(new URL(u).searchParams.get("page"));
    if (pg >= 2) return new Response("", { status: 429, headers: { "Retry-After": "1" } });
    return Response.json({ data: [{ id: 1, ani_id: "1", title: "a" }], pagination: { total_pages: 3, total: 300 } });
  }) as typeof fetch;
  await assert.rejects(crawlAnikotoMap({ fetch: f, sleep: async () => {}, minIntervalMs: 0 }), /page 2/);
});
test("authorizeCron rejects scheme/secret case and whitespace variants", () => {
  for (const h of ["bearer s", "BEARER s", "Bearer S", "Bearer s ", "Bearer  s", ""])
    assert.equal(authorizeCron(h, "s"), "unauthorized");
  assert.equal(authorizeCron("Bearer undefined", undefined), "misconfigured");
});
test("crawlAnikotoMap keeps an item that moves to page 1 during the crawl", async () => {
  let list = [1, 2, 3, 4, 5, 6];
  const f = (async (u: string) => {
    const pg = Number(new URL(u).searchParams.get("page"));
    const slice = list.slice((pg - 1) * 2, pg * 2);
    if (pg === 1) list = [5, 1, 2, 3, 4, 6];
    return Response.json({ data: slice.map((id) => ({ id, ani_id: String(id), title: "t" })), pagination: { total_pages: 3, total: 6 } });
  }) as typeof fetch;
  const out = await crawlAnikotoMap({ fetch: f, sleep: async () => {}, minIntervalMs: 0 });
  assert.ok(out.rows.some((r) => r.id === 5));
  assert.equal(new Set(out.rows.map((r) => r.id)).size, out.rows.length);
  assert.equal(out.pages, 3);
});

/** Fetch stub over a mutable list; `onRequest` can reorder it. Records requested pages. */
const listFetch = (
  getList: () => number[],
  totalPages: number,
  pages: number[],
  onRequest?: (pg: number, n: number) => void | Response,
) =>
  (async (u: string) => {
    const pg = Number(new URL(u).searchParams.get("page"));
    pages.push(pg);
    const slice = getList().slice((pg - 1) * 2, pg * 2);
    const custom = onRequest?.(pg, pages.length);
    if (custom) return custom;
    return Response.json({
      data: slice.map((id) => ({ id, ani_id: String(id), title: "t" })),
      pagination: { total_pages: totalPages, total: getList().length },
    });
  }) as typeof fetch;

test("crawlAnikotoMap re-read stops at the first page that adds nothing (1 extra request)", async () => {
  const pages: number[] = [];
  const f = listFetch(() => [1, 2, 3, 4, 5, 6], 3, pages);
  const out = await crawlAnikotoMap({ fetch: f, sleep: async () => {}, minIntervalMs: 0 });
  assert.deepEqual(pages, [1, 2, 3, 1]);
  assert.equal(out.rows.length, 6);
});

test("crawlAnikotoMap re-read never exceeds 5 extra pages", async () => {
  // Every request prepends a fresh id, so each re-read page always adds something new.
  let next = 1000;
  let list = Array.from({ length: 40 }, (_, i) => i + 1);
  const pages: number[] = [];
  const f = listFetch(() => list, 20, pages, () => {
    list = [next++, ...list];
  });
  await crawlAnikotoMap({ fetch: f, sleep: async () => {}, minIntervalMs: 0 });
  assert.equal(pages.length, 20 + 5);
  assert.deepEqual(pages.slice(20), [1, 2, 3, 4, 5]);
});

test("crawlAnikotoMap rejects when a re-read page fails", async () => {
  const pages: number[] = [];
  const f = listFetch(() => [1, 2, 3, 4], 2, pages, (_pg, n) => (n > 2 ? new Response("", { status: 500 }) : undefined));
  await assert.rejects(
    crawlAnikotoMap({ fetch: f, sleep: async () => {}, minIntervalMs: 0, maxRetries: 1 }),
    /page 1/,
  );
});

// ---- U1: sanitized, distinct errors ----

test("rebuildFailureResponse maps every stage to a fixed status and body", () => {
  assert.deepEqual(rebuildFailureResponse({ stage: "unauthorized" }), {
    status: 401,
    body: { ok: false, error: "unauthorized" },
  });
  assert.deepEqual(rebuildFailureResponse({ stage: "misconfigured" }), {
    status: 500,
    body: { ok: false, error: "misconfigured" },
  });
  assert.deepEqual(rebuildFailureResponse({ stage: "crawl", page: 7 }), {
    status: 502,
    body: { ok: false, error: "crawl_failed", page: 7 },
  });
  assert.deepEqual(rebuildFailureResponse({ stage: "crawl" }), {
    status: 502,
    body: { ok: false, error: "crawl_failed" },
  });
  assert.deepEqual(rebuildFailureResponse({ stage: "validation", entries: 12, required: 5000 }), {
    status: 422,
    body: { ok: false, error: "validation_failed", entries: 12, required: 5000 },
  });
  assert.deepEqual(rebuildFailureResponse({ stage: "write" }), {
    status: 503,
    body: { ok: false, error: "write_failed" },
  });
  assert.deepEqual(rebuildFailureResponse({ stage: "deadline" }), {
    status: 504,
    body: { ok: false, error: "deadline_exceeded" },
  });
});

test("rebuildFailureResponse never leaks extra fields such as raw error text", () => {
  const dirty = { stage: "crawl", page: 3, message: "secret upstream text", error: new Error("boom") };
  const { body } = rebuildFailureResponse(dirty as never);
  assert.deepEqual(Object.keys(body).sort(), ["error", "ok", "page"]);
  assert.ok(!JSON.stringify(body).includes("secret upstream text"));
});

test("classifyCrawlError separates deadline, page failures and unknown errors", () => {
  assert.deepEqual(classifyCrawlError(new CrawlDeadlineError("late")), { stage: "deadline" });
  assert.deepEqual(classifyCrawlError(new CrawlPageError(4, new Error("HTTP 500"))), { stage: "crawl", page: 4 });
  assert.deepEqual(classifyCrawlError(new Error("whatever")), { stage: "crawl" });
  assert.deepEqual(classifyCrawlError("string"), { stage: "crawl" });
});

test("a failing crawl rejects with a CrawlPageError carrying the page", async () => {
  const bad = () => new Response("boom", { status: 500 });
  const { fetchFn } = fakeApi(3, { 2: [bad(), bad(), bad()] });
  await assert.rejects(
    crawlAnikotoMap({ fetch: fetchFn, sleep: async () => {}, minIntervalMs: 0, maxRetries: 2 }),
    (e: unknown) => e instanceof CrawlPageError && e.page === 2 && /page 2/.test(e.message),
  );
});

test("evaluateCrawl failures report entries and required counts", () => {
  const few = evaluateCrawl({ rows: [{ id: 1, aniId: 1, title: "a" }], total: 1, pages: 1 });
  assert.deepEqual(few, {
    ok: false,
    reason: (few as { reason: string }).reason,
    entries: 1,
    required: 5000,
  });
  const partial = evaluateCrawl({ rows: [{ id: 1, aniId: 1, title: "a" }], total: 100, pages: 1 });
  assert.equal(partial.ok, false);
  assert.equal((partial as { entries: number }).entries, 1);
  assert.equal((partial as { required: number }).required, 90);
});

// ---- U2: internal deadline ----

test("deadline aborts before a long Retry-After would cross it", async () => {
  const { calls, fetchFn } = fakeApi(3, {
    2: [new Response("slow", { status: 429, headers: { "Retry-After": "60" } })],
  });
  let clock = 0;
  const sleeps: number[] = [];
  await assert.rejects(
    crawlAnikotoMap({
      fetch: fetchFn,
      sleep: async (ms) => {
        sleeps.push(ms);
        clock += ms;
      },
      now: () => clock,
      minIntervalMs: 0,
      deadline: 30_000,
    }),
    (e: unknown) => e instanceof CrawlDeadlineError,
  );
  assert.equal(calls.length, 2); // page 1, page 2 (429); no retry and no 60 s sleep
  assert.deepEqual(sleeps, []);
});

test("deadline aborts instead of starting a request that could not finish", async () => {
  const { calls, fetchFn } = fakeApi(3);
  let clock = 0;
  await assert.rejects(
    crawlAnikotoMap({
      fetch: fetchFn,
      sleep: async (ms) => void (clock += ms),
      now: () => clock,
      minIntervalMs: 2100,
      timeoutMs: 15_000,
      deadline: 10_000, // page 1 fits (15 s timeout does not, so even the first request is refused)
    }),
    CrawlDeadlineError,
  );
  assert.equal(calls.length, 0);
});

test("deadline aborts when the pacing sleep would cross it, never returning partial rows", async () => {
  const { calls, fetchFn } = fakeApi(10);
  let clock = 0;
  const result = await crawlAnikotoMap({
    fetch: fetchFn,
    sleep: async (ms) => void (clock += ms),
    now: () => clock,
    minIntervalMs: 2100,
    timeoutMs: 1000,
    deadline: 1_000_000,
  }).then((v) => ({ v }), (e) => ({ e }));
  assert.ok("v" in result); // sanity: ample deadline succeeds

  clock = 0;
  const tight = await crawlAnikotoMap({
    fetch: fetchFn,
    sleep: async (ms) => void (clock += ms),
    now: () => clock,
    minIntervalMs: 2100,
    timeoutMs: 1000,
    deadline: 8_000, // only ~3 pages fit
  }).then((v) => ({ v }), (e) => ({ e }));
  assert.ok("e" in tight);
  assert.ok(tight.e instanceof CrawlDeadlineError);
  assert.ok(!("v" in tight));
  assert.ok(calls.length > 0);
});

test("a normal crawl under the deadline still succeeds", async () => {
  const { fetchFn } = fakeApi(3);
  let clock = 0;
  const out = await crawlAnikotoMap({
    fetch: fetchFn,
    sleep: async (ms) => void (clock += ms),
    now: () => clock,
    minIntervalMs: 2100,
    timeoutMs: 15_000,
    deadline: 270_000,
  });
  assert.deepEqual(out.rows.map((r) => r.id), [1, 2, 3]);
});
