import { revalidateTag } from "next/cache";
import { authorizeCron, crawlAnikotoMap, evaluateCrawl } from "@/lib/anikoto-map";
import { ANIKOTO_MAP_TAG, writeAnikotoMap } from "@/lib/anikoto-map-store";

// No `runtime` export: it is incompatible with cacheComponents, and Node.js is the default.
// The crawl is paced under the API rate limit (60 requests / 120 s): ~112 pages take about 4 minutes.
export const maxDuration = 300;

/**
 * Rebuilds the AniList → Anikoto map and overwrites the Blob. Called every 6 hours by GitHub Actions.
 * Authorization: Bearer <CRON_SECRET>
 * 200 { ok, entries, pages, durationMs } · 401 bad or missing secret · 500 CRON_SECRET unset
 * 502 crawl failed · 422 crawl rejected by validation (the stored map is left untouched)
 */
async function rebuild(request: Request): Promise<Response> {
  const auth = authorizeCron(request.headers.get("authorization"), process.env.CRON_SECRET);
  if (auth === "misconfigured") {
    return Response.json({ ok: false, error: "CRON_SECRET is not configured" }, { status: 500 });
  }
  if (auth === "unauthorized") {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const started = Date.now();
  try {
    const crawl = await crawlAnikotoMap();
    const result = evaluateCrawl(crawl);
    if (!result.ok) {
      return Response.json(
        { ok: false, error: result.reason, rows: crawl.rows.length, total: crawl.total, pages: crawl.pages, durationMs: Date.now() - started },
        { status: 422 },
      );
    }
    await writeAnikotoMap(result.map);
    // { expire: 0 }: the next read blocks on the fresh blob instead of serving the old map once more.
    revalidateTag(ANIKOTO_MAP_TAG, { expire: 0 });
    return Response.json({
      ok: true,
      entries: Object.keys(result.map).length,
      pages: crawl.pages,
      durationMs: Date.now() - started,
    });
  } catch (error) {
    console.error("Anikoto map rebuild failed", error);
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Rebuild failed", durationMs: Date.now() - started },
      { status: 502 },
    );
  }
}

export const GET = rebuild;
export const POST = rebuild;
