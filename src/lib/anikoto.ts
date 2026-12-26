/** Anikoto series API: `GET /series/{id}` lists every episode with its episode_embed_id. */
export const ANIKOTO_API = "https://anikotoapi.site";

const MAX_ID = 2_147_483_647; // Largest signed 32-bit integer: ids above it are not real Anikoto ids, so they are rejected

/** Positive integer from a URL segment; null for anything else. */
export function parsePositiveId(raw: string): number | null {
  if (!/^\d{1,10}$/.test(raw)) return null;
  const id = Number(raw);
  return id > 0 && id <= MAX_ID ? id : null;
}

/**
 * Anikoto series id among the Anikoto rows of one AniList id. Some AniList ids have a regular
 * release and an uncensored one ("(Uncensored)", "[Uncensored]", "[UNCENSORED]"): the regular one
 * wins, then the lowest id, so the answer is stable.
 */
export function pickAnikotoId(rows: { id: number; title: string }[]): number | null {
  const uncensored = (title: string) => /uncensored/i.test(title);
  const [best] = [...rows].sort(
    (a, b) => Number(uncensored(a.title)) - Number(uncensored(b.title)) || a.id - b.id,
  );
  return best ? best.id : null;
}

export type EpisodeEmbed = { anikotoId: number; episodeEmbedId: number };

/**
 * HTTP response of GET /api/anikoto/{anilistId}/{episode}.
 * Any rejection of `lookup` is an Anikoto API failure (502). The error is matched by
 * outcome, not by class: errors crossing a "use cache" boundary arrive as plain Errors.
 */
export async function episodeResponse(
  rawAnilistId: string,
  rawEpisode: string,
  lookup: (anilistId: number, episode: number) => Promise<EpisodeEmbed | null>,
): Promise<Response> {
  const anilistId = parsePositiveId(rawAnilistId);
  const episode = parsePositiveId(rawEpisode);
  if (anilistId == null || episode == null) {
    return Response.json({ error: "anilistId y episode deben ser enteros positivos" }, { status: 400 });
  }

  let found: EpisodeEmbed | null;
  try {
    found = await lookup(anilistId, episode);
  } catch (error) {
    console.error("Anikoto lookup failed", error);
    return Response.json({ error: "No se pudo consultar la API de Anikoto" }, { status: 502 });
  }
  if (!found) {
    return Response.json({ error: "Episodio no encontrado en Anikoto" }, { status: 404 });
  }
  return Response.json({ anilistId, episode, ...found });
}

/**
 * The episode_embed_id of one episode from a `/series/{id}` response body.
 * The API sends it as a numeric string ("130043"); anything else counts as missing.
 */
export function pickEpisodeEmbedId(body: unknown, episode: number): number | null {
  const episodes = (body as { data?: { episodes?: unknown } } | null)?.data?.episodes;
  if (!Array.isArray(episodes)) return null;

  const match = episodes.find(
    (e): e is { episode_embed_id?: unknown } =>
      !!e && typeof e === "object" && Number((e as { number?: unknown }).number) === episode,
  );
  const raw = match?.episode_embed_id;
  const text = typeof raw === "number" ? String(raw) : raw;
  if (typeof text !== "string") return null;
  return parsePositiveId(text);
}
