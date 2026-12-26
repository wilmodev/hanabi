import { createHash, timingSafeEqual } from "node:crypto";
import { ANIKOTO_API, pickAnikotoId } from "./anikoto.ts";

/** Pure helpers and the crawler for the AniList id → Anikoto series id map. No Next imports (tested with node --test). */

export type AnikotoRow = { id: number; aniId: number; title: string };
/** `{ [anilistId]: anikotoSeriesId }`, JSON-serializable. */
export type AnikotoMap = Record<string, number>;
export type RecentAnimePage = { rows: AnikotoRow[]; totalPages: number; total: number };

/** The map must never shrink below this many entries (guards against partial crawls). */
export const MIN_MAP_ENTRIES = 5000;
/** Share of `pagination.total` the crawl must have collected as rows with a usable ani_id. */
export const MIN_CRAWL_COVERAGE = 0.9;

const PER_PAGE = 100;

const positiveInt = (value: unknown): number | null =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;

/** One `/recent-anime` response. Rows without a numeric ani_id or a valid id are skipped; a malformed body throws. */
export function parseRecentAnimePage(json: unknown): RecentAnimePage {
  const body = json as { data?: unknown; pagination?: { total_pages?: unknown; total?: unknown } } | null;
  const totalPages = positiveInt(body?.pagination?.total_pages);
  if (!body || !Array.isArray(body.data) || totalPages == null) {
    throw new Error("Unexpected /recent-anime response shape");
  }
  const rows: AnikotoRow[] = [];
  for (const item of body.data) {
    const row = item as { id?: unknown; ani_id?: unknown; title?: unknown } | null;
    const id = positiveInt(row?.id);
    const rawAni = typeof row?.ani_id === "number" ? String(row.ani_id) : row?.ani_id;
    if (id == null || typeof rawAni !== "string" || !/^\d{1,10}$/.test(rawAni)) continue;
    const aniId = Number(rawAni);
    if (aniId <= 0) continue;
    rows.push({ id, aniId, title: typeof row?.title === "string" ? row.title : "" });
  }
  const total = positiveInt(body.pagination?.total) ?? rows.length;
  return { rows, totalPages, total };
}

/** One entry per ani_id; duplicates resolved with pickAnikotoId (regular over uncensored, then lowest id). */
export function buildAnikotoMap(rows: AnikotoRow[]): AnikotoMap {
  const byAni = new Map<number, { id: number; title: string }[]>();
  for (const { id, aniId, title } of rows) {
    const list = byAni.get(aniId);
    if (list) list.push({ id, title });
    else byAni.set(aniId, [{ id, title }]);
  }
  const map: AnikotoMap = {};
  for (const [aniId, list] of byAni) {
    const id = pickAnikotoId(list);
    if (id != null) map[String(aniId)] = id;
  }
  return map;
}

export type Validation = { ok: true } | { ok: false; reason: string };

export function validateMap(map: AnikotoMap, expectedMin: number): Validation {
  const entries = Object.keys(map).length;
  if (entries === 0 || entries < expectedMin) {
    return { ok: false, reason: `map has ${entries} entries, expected at least ${expectedMin}` };
  }
  return { ok: true };
}

export type Crawl = { rows: AnikotoRow[]; total: number; pages: number };
export type CrawlEvaluation =
  | { ok: true; map: AnikotoMap }
  | { ok: false; reason: string; entries: number; required: number };

/** Decides whether a finished crawl is good enough to replace the stored map. */
export function evaluateCrawl(crawl: Crawl): CrawlEvaluation {
  const minRows = Math.ceil(crawl.total * MIN_CRAWL_COVERAGE);
  if (crawl.rows.length < minRows) {
    return {
      ok: false,
      reason: `crawl collected ${crawl.rows.length} rows with an ani_id, expected at least ${minRows} (90% of ${crawl.total})`,
      entries: crawl.rows.length,
      required: minRows,
    };
  }
  const map = buildAnikotoMap(crawl.rows);
  const valid = validateMap(map, MIN_MAP_ENTRIES);
  return valid.ok
    ? { ok: true, map }
    : { ok: false, reason: valid.reason, entries: Object.keys(map).length, required: MIN_MAP_ENTRIES };
}

/** Where a rebuild went wrong. Carries no upstream text: it is the only input to the HTTP response. */
export type RebuildFailure =
  | { stage: "unauthorized" }
  | { stage: "misconfigured" }
  | { stage: "crawl"; page?: number }
  | { stage: "validation"; entries: number; required: number }
  | { stage: "write" }
  | { stage: "deadline" };

/** Fixed status and body per stage; never echoes raw error text from the API or Blob. */
export function rebuildFailureResponse(failure: RebuildFailure): { status: number; body: Record<string, unknown> } {
  switch (failure.stage) {
    case "unauthorized":
      return { status: 401, body: { ok: false, error: "unauthorized" } };
    case "misconfigured":
      return { status: 500, body: { ok: false, error: "misconfigured" } };
    case "crawl":
      return {
        status: 502,
        body: { ok: false, error: "crawl_failed", ...(failure.page != null ? { page: failure.page } : {}) },
      };
    case "validation":
      return {
        status: 422,
        body: { ok: false, error: "validation_failed", entries: failure.entries, required: failure.required },
      };
    case "write":
      return { status: 503, body: { ok: false, error: "write_failed" } };
    case "deadline":
      return { status: 504, body: { ok: false, error: "deadline_exceeded" } };
  }
}

/** The crawl could not finish before its internal deadline; no work was started that could not complete. */
export class CrawlDeadlineError extends Error {
  constructor(message = "Anikoto crawl would exceed its deadline") {
    super(message);
    this.name = "CrawlDeadlineError";
  }
}

/** A page still failed after its retries. */
export class CrawlPageError extends Error {
  readonly page: number;
  constructor(page: number, cause?: unknown) {
    super(`Anikoto crawl failed at page ${page}`, { cause });
    this.name = "CrawlPageError";
    this.page = page;
  }
}

/** Maps an error thrown by `crawlAnikotoMap` to a failure stage. */
export function classifyCrawlError(error: unknown): RebuildFailure {
  if (error instanceof CrawlDeadlineError) return { stage: "deadline" };
  if (error instanceof CrawlPageError) return { stage: "crawl", page: error.page };
  return { stage: "crawl" };
}

/** `Authorization` header vs CRON_SECRET: "misconfigured" when no secret is set, else a constant-time compare. */
export function authorizeCron(
  header: string | null,
  secret: string | undefined,
): "ok" | "unauthorized" | "misconfigured" {
  if (!secret) return "misconfigured";
  if (header == null) return "unauthorized";
  // Hash both sides so the buffers have equal length whatever the caller sent.
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(header), digest(`Bearer ${secret}`)) ? "ok" : "unauthorized";
}

export type CrawlOptions = {
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  /** Minimum gap between request starts. Limit is 60 per 120 s per IP, so 2100 ms stays under it. */
  minIntervalMs?: number;
  timeoutMs?: number;
  /** Retries per page after the first attempt (429, 5xx, network errors, bad bodies). */
  maxRetries?: number;
  /** Absolute timestamp (same clock as `now`). No wait or request starts if it could not finish before it. */
  deadline?: number;
};

const realSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const MAX_RETRY_AFTER_MS = 120_000;
/** Upper bound on pages re-read after the main pass to catch items that moved during the crawl. */
const MAX_REREAD_PAGES = 5;

/**
 * Crawls every `/recent-anime` page sequentially, paced under the API rate limit.
 * Any page that still fails after its retries rejects the whole crawl: a partial map is never returned.
 */
export async function crawlAnikotoMap(options: CrawlOptions = {}): Promise<Crawl> {
  const {
    fetch: fetchFn = fetch,
    sleep = realSleep,
    now = Date.now,
    minIntervalMs = 2100,
    timeoutMs = 15_000,
    maxRetries = 4,
    deadline = Infinity,
  } = options;
  let lastStart = -Infinity;

  async function fetchPage(page: number): Promise<RecentAnimePage> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const wait = Math.max(0, lastStart + minIntervalMs - now());
      // Pacing sleep plus the worst-case request must fit before the deadline.
      if (now() + wait + timeoutMs > deadline) throw new CrawlDeadlineError();
      if (wait > 0) await sleep(wait);
      lastStart = now();
      let retryAfterMs = Math.min(1000 * 2 ** attempt, 30_000);
      try {
        const res = await fetchFn(`${ANIKOTO_API}/recent-anime?page=${page}&per_page=${PER_PAGE}`, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (res.ok) return parseRecentAnimePage(await res.json());
        lastError = new Error(`HTTP ${res.status}`);
        const header = Number(res.headers.get("Retry-After"));
        if (res.status === 429 && Number.isFinite(header) && header > 0) {
          retryAfterMs = Math.min(header * 1000, MAX_RETRY_AFTER_MS);
        } else if (res.status === 429) {
          retryAfterMs = 30_000; // window is 120 s; a short wait here is better than hammering
        } else if (res.status < 500) {
          break; // other 4xx will not improve
        }
      } catch (error) {
        lastError = error;
      }
      if (attempt < maxRetries) {
        if (now() + retryAfterMs > deadline) throw new CrawlDeadlineError();
        await sleep(retryAfterMs);
      }
    }
    throw new CrawlPageError(page, lastError);
  }

  const first = await fetchPage(1);
  // Dedupe on the Anikoto series id: the same row can be seen twice when the list shifts mid-crawl.
  const byId = new Map<number, AnikotoRow>();
  const collect = (rows: AnikotoRow[]) => {
    let added = 0;
    for (const row of rows) {
      if (byId.has(row.id)) continue;
      byId.set(row.id, row);
      added++;
    }
    return added;
  };
  collect(first.rows);
  for (let page = 2; page <= first.totalPages; page++) {
    collect((await fetchPage(page)).rows);
  }
  // The list is sorted by updated_at desc and the crawl takes minutes: an anime updated meanwhile jumps to
  // page 1 (already read) and shifts later items down, so one crossing a page boundary is skipped. Re-read
  // from page 1 while pages still yield unseen ids (bounded). A failure here fails the crawl like any page.
  const maxRereads = Math.min(MAX_REREAD_PAGES, first.totalPages);
  for (let page = 1; page <= maxRereads; page++) {
    if (collect((await fetchPage(page)).rows) === 0) break;
  }
  return { rows: [...byId.values()], total: first.total, pages: first.totalPages };
}
