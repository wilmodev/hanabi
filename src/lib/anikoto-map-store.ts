import { get, put } from "@vercel/blob";
import { cacheLife, cacheTag } from "next/cache";
import seed from "../../data/anikoto-map.json";
import type { AnikotoMap } from "./anikoto-map.ts";

export const ANIKOTO_MAP_TAG = "anikoto-map";
/** Fixed pathname: every successful rebuild overwrites this one blob. */
export const ANIKOTO_MAP_PATHNAME = "anikoto/map.json";

/**
 * The store is read and written with BLOB_READ_WRITE_TOKEN and the blob is private: the map is not
 * secret, but nothing else needs to read it, so there is no public URL to scrape or hotlink.
 * Create the Vercel Blob store as "Private".
 */
const ACCESS = "private" as const;

/** Blob content, cached for hours and refreshed by revalidateTag. Throws on any problem, so errors are never cached. */
async function readBlobMap(): Promise<AnikotoMap> {
  "use cache";
  cacheLife("hours");
  cacheTag(ANIKOTO_MAP_TAG);

  const result = await get(ANIKOTO_MAP_PATHNAME, {
    access: ACCESS,
    useCache: false,
    abortSignal: AbortSignal.timeout(10_000),
  });
  if (!result || result.statusCode !== 200) throw new Error("Anikoto map blob not found");
  const map: unknown = await new Response(result.stream).json();
  if (!map || typeof map !== "object" || Array.isArray(map)) throw new Error("Anikoto map blob is malformed");
  return map as AnikotoMap;
}

/**
 * AniList id → Anikoto series id map. Blob when configured, otherwise (or on any error) the seed bundled
 * in the repo. The fallback lives outside the cached function on purpose: a failure throws inside
 * readBlobMap, which "use cache" never stores, so the next request retries Blob instead of
 * pinning the seed for hours.
 */
export async function getAnikotoMap(): Promise<AnikotoMap> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return seed as AnikotoMap;
  try {
    return await readBlobMap();
  } catch (error) {
    console.error("Anikoto map: Blob unavailable, using the bundled seed", error);
    return seed as AnikotoMap;
  }
}

/** Overwrites the stored map. Callers must have validated it first. */
export async function writeAnikotoMap(map: AnikotoMap): Promise<void> {
  await put(ANIKOTO_MAP_PATHNAME, JSON.stringify(map), {
    access: ACCESS,
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
}
