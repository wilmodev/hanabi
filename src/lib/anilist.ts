import { cacheLife } from "next/cache";
import { currentSeason } from "./format";
import {
  hasNextPage,
  JIKAN_MAX_PAGES,
  KITSU_MAX_EPISODES,
  KITSU_PAGE_SIZE,
  parseJikanEpisodes,
  parseKitsuEpisodes,
  parseKitsuMapping,
} from "./episode-thumbs";
import { buildEpisodes, buildSeasonChain, fillThumbnails, type Episode, type SeasonLinks, type StreamingEpisode } from "./seasons";

const ENDPOINT = "https://graphql.anilist.co";

export type Anime = {
  id: number;
  title: { romaji: string; english: string | null };
  coverImage: { extraLarge: string; large: string; color: string | null };
  bannerImage: string | null;
  averageScore: number | null;
  seasonYear: number | null;
  episodes: number | null;
  format: string | null;
  genres: string[];
  siteUrl: string;
  nextAiringEpisode: { episode: number; airingAt: number } | null;
};

export type HomeData = {
  trending: Anime[];
  season: Anime[];
  topRated: Anime[];
};

/** AniList media formats exposed as catalog pages. */
export type CatalogFormat = "TV" | "MOVIE" | "OVA";

// Synopses are only requested on detail queries: AniList has them in English only, so lists stay light.
const FIELDS = `
  id
  title { romaji english }
  coverImage { extraLarge large color }
  bannerImage
  averageScore
  seasonYear
  episodes
  format
  genres
  siteUrl
  nextAiringEpisode { episode airingAt }
`;

const HOME_QUERY = `
  query Home($season: MediaSeason, $year: Int) {
    trending: Page(perPage: 20) {
      media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { ${FIELDS} }
    }
    season: Page(perPage: 20) {
      media(type: ANIME, season: $season, seasonYear: $year, sort: POPULARITY_DESC, isAdult: false) { ${FIELDS} }
    }
    topRated: Page(perPage: 20) {
      media(type: ANIME, sort: SCORE_DESC, isAdult: false) { ${FIELDS} }
    }
  }
`;

const CATALOG_QUERY = `
  query Catalog($format: MediaFormat) {
    Page(perPage: 40) {
      media(type: ANIME, format: $format, sort: POPULARITY_DESC, isAdult: false) { ${FIELDS} }
    }
  }
`;

const SEARCH_QUERY = `
  query Search($search: String) {
    Page(perPage: 40) {
      media(type: ANIME, search: $search, sort: SEARCH_MATCH, isAdult: false) { ${FIELDS} }
    }
  }
`;

type PageResult = { media: Anime[] };

const POPULAR_QUERY = `
  query Popular($page: Int, $perPage: Int) {
    Page(page: $page, perPage: $perPage) {
      pageInfo { hasNextPage }
      media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) { ${FIELDS} }
    }
  }
`;

export const POPULAR_PAGE_SIZE = 24;

export type PopularPage = { items: Anime[]; hasNextPage: boolean };

async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  // AniList reports GraphQL errors (e.g. 404 "Not Found.") in the body, so read it before the status.
  const json = (await res.json().catch(() => ({}))) as { data?: T | null; errors?: { message: string }[] };
  if (json.errors?.length) throw new Error(json.errors[0].message);
  if (!res.ok || !json.data) throw new Error(`AniList respondió ${res.status}`);
  return json.data;
}

/** Home rows, cached for an hour (AniList rate-limits at ~90 req/min). */
export async function getHomeData(): Promise<HomeData> {
  "use cache";
  cacheLife("hours");
  const d = await gql<Record<keyof HomeData, PageResult>>(HOME_QUERY, currentSeason(new Date()));
  return { trending: d.trending.media, season: d.season.media, topRated: d.topRated.media };
}

export async function getCatalog(format: CatalogFormat): Promise<Anime[]> {
  "use cache";
  cacheLife("hours");
  const d = await gql<{ Page: PageResult }>(CATALOG_QUERY, { format });
  return d.Page.media;
}

export async function searchAnime(search: string): Promise<Anime[]> {
  "use cache";
  cacheLife("hours");
  const d = await gql<{ Page: PageResult }>(SEARCH_QUERY, { search });
  return d.Page.media;
}

/** All-time most popular anime, one page at a time (for "Todos los animes"). */
export async function getPopular(page: number): Promise<PopularPage> {
  "use cache";
  cacheLife("hours");
  const d = await gql<{ Page: PageResult & { pageInfo: { hasNextPage: boolean } } }>(POPULAR_QUERY, {
    page,
    perPage: POPULAR_PAGE_SIZE,
  });
  return { items: d.Page.media, hasNextPage: d.Page.pageInfo.hasNextPage };
}

// ---------- Seasons & episodes (/anime/[id]) ----------

/** Formats that count as a "season" in a PREQUEL/SEQUEL chain (movies and OVAs are listed apart). */
const SEASON_FORMATS = new Set(["TV", "TV_SHORT", "ONA"]);

type RelationEdge = {
  relationType: string;
  node: { id: number; type: string; format: string | null; title: { romaji: string; english: string | null }; coverImage: { large: string; color: string | null }; seasonYear: number | null };
};

const LINKS_QUERY = `
  query Links($id: Int) {
    Media(id: $id, type: ANIME) {
      relations { edges { relationType(version: 2) node { id type format } } }
    }
  }
`;

export async function getSeasonLinks(id: number): Promise<SeasonLinks> {
  "use cache";
  cacheLife("days");
  const d = await gql<{ Media: { relations: { edges: Pick<RelationEdge, "relationType" | "node">[] } } }>(LINKS_QUERY, { id });
  const pick = (type: string) =>
    d.Media.relations.edges.find((e) => e.relationType === type && e.node.type === "ANIME" && SEASON_FORMATS.has(e.node.format ?? ""))
      ?.node.id ?? null;
  return { prequel: pick("PREQUEL"), sequel: pick("SEQUEL") };
}

export type SeasonSummary = Pick<Anime, "id" | "title" | "seasonYear" | "episodes" | "format" | "coverImage"> & { status: string };

const SEASONS_QUERY = `
  query Seasons($ids: [Int]) {
    Page(perPage: 25) {
      media(id_in: $ids, type: ANIME) { id status title { romaji english } seasonYear episodes format coverImage { extraLarge large color } }
    }
  }
`;

export async function getSeasons(id: number): Promise<SeasonSummary[]> {
  "use cache";
  cacheLife("hours");
  const ids = await buildSeasonChain(id, getSeasonLinks);
  const d = await gql<{ Page: { media: SeasonSummary[] } }>(SEASONS_QUERY, { ids });
  const byId = new Map(d.Page.media.map((m) => [m.id, m]));
  return ids.map((i) => byId.get(i)).filter((m): m is SeasonSummary => !!m);
}

export type AnimeDetail = Anime & {
  /** MyAnimeList id, for the megaplay /mal/ fallback source; null when AniList has none. */
  idMal: number | null;
  /** English synopsis with AniList markup; render it through cleanDescription. */
  description: string | null;
  status: string;
  studios: { nodes: { name: string }[] };
  streamingEpisodes: StreamingEpisode[];
  trailer: { id: string; site: string } | null;
  airingSchedule: { nodes: { episode: number; airingAt: number }[] };
  relations: { edges: RelationEdge[] };
  /** Built at fetch time, from the same snapshot as airingSchedule(notYetAired). */
  episodeList: Episode[];
};

const DETAIL_QUERY = `
  query Detail($id: Int) {
    Media(id: $id, type: ANIME) {
      ${FIELDS}
      idMal
      description(asHtml: false)
      status
      studios(isMain: true) { nodes { name } }
      streamingEpisodes { title thumbnail url site }
      trailer { id site }
      airingSchedule(notYetAired: true, perPage: 25) { nodes { episode airingAt } }
      relations {
        edges {
          relationType(version: 2)
          node { id type format title { romaji english } coverImage { large color } seasonYear }
        }
      }
    }
  }
`;

// ---------- Fallback episode thumbnails: network (thin; parsing is in episode-thumbs.ts) ----------

const THUMB_TIMEOUT_MS = 4000;

async function getThumbJson(url: string, headers?: HeadersInit): Promise<unknown> {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(THUMB_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${url} responded ${res.status}`);
  return res.json();
}

const KITSU_HEADERS = { Accept: "application/vnd.api+json" };

/** Cached per MAL id. Throws on failure so an error is never cached as an empty success. */
async function fetchJikanThumbs(malId: number): Promise<[number, string][]> {
  "use cache";
  cacheLife("days");
  const entries = new Map<number, string>();
  for (let page = 1; page <= JIKAN_MAX_PAGES; page++) {
    const json = await getThumbJson(`https://api.jikan.moe/v4/anime/${malId}/videos/episodes?page=${page}`);
    for (const [n, url] of parseJikanEpisodes(json)) if (!entries.has(n)) entries.set(n, url);
    if (!hasNextPage(json)) break;
  }
  return [...entries];
}

/** Cached per MAL id and page set. Throws on failure (see above). */
async function fetchKitsuThumbs(malId: number, pages: number[]): Promise<[number, string][]> {
  "use cache";
  cacheLife("days");
  const mapping = await getThumbJson(
    `https://kitsu.io/api/edge/mappings?filter[externalSite]=myanimelist/anime&filter[externalId]=${malId}&include=item`,
    KITSU_HEADERS,
  );
  const kitsuId = parseKitsuMapping(mapping);
  if (!kitsuId) return [];
  const results = await Promise.all(
    pages.map((p) =>
      getThumbJson(
        `https://kitsu.io/api/edge/anime/${kitsuId}/episodes?page[limit]=${KITSU_PAGE_SIZE}&page[offset]=${p * KITSU_PAGE_SIZE}&sort=number`,
        KITSU_HEADERS,
      ),
    ),
  );
  return results.flatMap((json) => [...parseKitsuEpisodes(json)]);
}

/** Never throws: any failure yields an empty map (and is not cached). */
export async function getJikanThumbnails(malId: number): Promise<Map<number, string>> {
  try {
    return new Map(await fetchJikanThumbs(malId));
  } catch {
    return new Map();
  }
}

/** Never throws. Fetches only the Kitsu pages covering `missing` (first 100 episodes). */
export async function getKitsuThumbnails(malId: number, missing: number[]): Promise<Map<number, string>> {
  const pages = [
    ...new Set(
      missing.filter((n) => n >= 1 && n <= KITSU_MAX_EPISODES).map((n) => Math.floor((n - 1) / KITSU_PAGE_SIZE)),
    ),
  ].sort((a, b) => a - b);
  if (pages.length === 0) return new Map();
  try {
    return new Map(await fetchKitsuThumbs(malId, pages));
  } catch {
    return new Map();
  }
}

/** Total wait the page accepts for fallback thumbnails (each source chains two 4s requests). */
const THUMBS_BUDGET_MS = 3000;

/**
 * Resolves with an empty map once the budget runs out. The lookup keeps running: a late success
 * still lands in its own days-long cache and is used on the next render.
 */
function withinBudget(lookup: Promise<Map<number, string>>): Promise<Map<number, string>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<Map<number, string>>((resolve) => {
    timer = setTimeout(() => resolve(new Map()), THUMBS_BUDGET_MS);
  });
  return Promise.race([lookup, expired]).finally(() => clearTimeout(timer));
}

/** One anime with its episode sources (AniList data only, so it stays fast); null when AniList has no anime with that id. */
export async function getAnimeDetail(id: number): Promise<AnimeDetail | null> {
  "use cache";
  cacheLife("hours");
  try {
    const { Media: m } = await gql<{ Media: Omit<AnimeDetail, "episodeList"> }>(DETAIL_QUERY, { id });
    const episodeList = buildEpisodes(
      { episodes: m.episodes, nextAiringEpisode: m.nextAiringEpisode, streamingEpisodes: m.streamingEpisodes, airingSchedule: m.airingSchedule.nodes },
      Date.now(),
    );
    return { ...m, episodeList };
  } catch (error) {
    if (error instanceof Error && /not found/i.test(error.message)) return null;
    throw error;
  }
}

/**
 * The anime's episodes with thumbnail gaps filled from Jikan (MAL), then Kitsu. Slow on a cold cache
 * (up to the `withinBudget` limit), so only the anime page calls it, inside its own Suspense boundary.
 * Null when AniList has no anime with that id.
 */
export async function getEpisodeListWithThumbnails(id: number): Promise<Episode[] | null> {
  "use cache";
  // Short on purpose: the Jikan/Kitsu lookups keep their own days-long cache, so a lookup that
  // missed the budget is picked up within minutes instead of leaving the cards bare for hours.
  cacheLife("minutes");
  const anime = await getAnimeDetail(id);
  if (!anime) return null;
  // AniList has few episode images: fall back to Jikan (MAL), then Kitsu, only for the gaps.
  const missing = anime.episodeList.filter((e) => e.aired && e.thumbnail == null).map((e) => e.number);
  if (anime.idMal == null || missing.length === 0) return anime.episodeList;
  const [jikan, kitsu] = await Promise.all([
    withinBudget(getJikanThumbnails(anime.idMal)),
    withinBudget(getKitsuThumbnails(anime.idMal, missing)),
  ]);
  return fillThumbnails(anime.episodeList, jikan, kitsu);
}

/** Card-sized copy of a richer media object (what "Mi lista" stores and client components receive). */
export function toCard(a: Anime): Anime {
  const { id, title, coverImage, bannerImage, averageScore, seasonYear, episodes, format, genres, siteUrl, nextAiringEpisode } = a;
  return { id, title, coverImage, bannerImage, averageScore, seasonYear, episodes, format, genres, siteUrl, nextAiringEpisode };
}
