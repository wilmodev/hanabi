import { revalidateTag } from "next/cache";
import {
  authorizeCron,
  classifyCrawlError,
  crawlAnikotoMap,
  evaluateCrawl,
  rebuildFailureResponse,
  type RebuildFailure,
} from "@/lib/anikoto-map";
import { ANIKOTO_MAP_TAG, writeAnikotoMap } from "@/lib/anikoto-map-store";

// No `runtime` export: it is incompatible with cacheComponents, and Node.js is the default.
// The crawl is paced under the API rate limit (60 requests / 120 s): ~112 pages take about 4 minutes.
export const maxDuration = 300;
/** The crawl gives up at this point, leaving ~30 s of the 300 s budget for the Blob write. */
const CRAWL_BUDGET_MS = 270_000;

/**
 * Rebuilds the AniList → Anikoto map and overwrites the Blob. Called every 6 hours by GitHub Actions.
 * Authorization: Bearer <CRON_SECRET>
 * 200 { ok, entries, pages, durationMs }
 * Failures never carry raw upstream text: { ok: false, error } with
 * 401 unauthorized · 500 misconfigured · 502 crawl_failed (+ page when known) · 422 validation_failed (+ entries,
 * required) · 503 write_failed · 504 deadline_exceeded. The stored map is untouched on every failure.
 */
function fail(failure: RebuildFailure, error?: unknown): Response {
  // Full detail stays in the server logs; never log the secret or the Authorization header.
  if (error !== undefined) console.error(`Anikoto map rebuild failed at stage "${failure.stage}"`, error);
  else console.error(`Anikoto map rebuild failed at stage "${failure.stage}"`);
  const { status, body } = rebuildFailureResponse(failure);
  return Response.json(body, { status });
}

async function rebuild(request: Request): Promise<Response> {
  const auth = authorizeCron(request.headers.get("authorization"), process.env.CRON_SECRET);
  if (auth === "misconfigured") return fail({ stage: "misconfigured" });
  if (auth === "unauthorized") return fail({ stage: "unauthorized" });

  const started = Date.now();
  let crawl;
  try {
    crawl = await crawlAnikotoMap({ deadline: started + CRAWL_BUDGET_MS });
  } catch (error) {
    return fail(classifyCrawlError(error), error);
  }

  const result = evaluateCrawl(crawl);
  if (!result.ok) {
    return fail({ stage: "validation", entries: result.entries, required: result.required }, result.reason);
  }

  try {
    await writeAnikotoMap(result.map);
    // { expire: 0 }: the next read blocks on the fresh blob instead of serving the old map once more.
    revalidateTag(ANIKOTO_MAP_TAG, { expire: 0 });
  } catch (error) {
    return fail({ stage: "write" }, error);
  }
  return Response.json({
    ok: true,
    entries: Object.keys(result.map).length,
    pages: crawl.pages,
    durationMs: Date.now() - started,
  });
}

export const GET = rebuild;
export const POST = rebuild;
