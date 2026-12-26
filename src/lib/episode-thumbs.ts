import { parseEpisodeNumber } from "./seasons.ts";

/** Pure parsers for fallback episode thumbnails (Jikan/MAL, Kitsu); the network side lives in anilist.ts. */

export const KITSU_PAGE_SIZE = 20;
export const KITSU_MAX_EPISODES = 100;
export const JIKAN_MAX_PAGES = 2;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null;
const str = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v : null);

// ---------- Pure parsers ----------

/** Kitsu anime id from a `/mappings?include=item` response. */
export function parseKitsuMapping(json: unknown): string | null {
  if (!isObj(json)) return null;
  if (Array.isArray(json.included)) {
    for (const item of json.included) {
      if (isObj(item) && item.type === "anime" && str(item.id)) return item.id as string;
    }
  }
  const first = Array.isArray(json.data) ? json.data[0] : null;
  if (!isObj(first) || !isObj(first.relationships)) return null;
  const item = first.relationships.item;
  const data = isObj(item) ? item.data : null;
  return isObj(data) ? str(data.id) : null;
}

/** episode number → thumbnail url from a Kitsu `/anime/{id}/episodes` page. */
export function parseKitsuEpisodes(json: unknown): Map<number, string> {
  const map = new Map<number, string>();
  if (!isObj(json) || !Array.isArray(json.data)) return map;
  for (const row of json.data) {
    const a = isObj(row) && isObj(row.attributes) ? row.attributes : null;
    if (!a || typeof a.number !== "number" || !isObj(a.thumbnail)) continue;
    const t = a.thumbnail;
    const url = str(t.original) ?? str(t.large) ?? str(t.medium) ?? str(t.small);
    if (url && !map.has(a.number)) map.set(a.number, url);
  }
  return map;
}

/** MAL serves generic icons when an episode video has no real picture. */
function isPlaceholder(url: string): boolean {
  return /icon_|\/images\/episodes\/videos\//i.test(url);
}

/** episode number → thumbnail url from a Jikan `/anime/{id}/videos/episodes` page (parsed defensively). */
export function parseJikanEpisodes(json: unknown): Map<number, string> {
  const map = new Map<number, string>();
  if (!isObj(json) || !Array.isArray(json.data)) return map;
  for (const row of json.data) {
    if (!isObj(row) || typeof row.episode !== "string") continue;
    const n = parseEpisodeNumber(row.episode);
    const jpg = isObj(row.images) && isObj(row.images.jpg) ? row.images.jpg : null;
    const url = jpg ? str(jpg.image_url) : null;
    if (n == null || !url || isPlaceholder(url)) continue;
    if (!map.has(n)) map.set(n, url);
  }
  return map;
}

export function hasNextPage(json: unknown): boolean {
  return isObj(json) && isObj(json.pagination) && json.pagination.has_next_page === true;
}
