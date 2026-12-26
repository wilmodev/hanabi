import { cacheLife } from "next/cache";
import { getAnikotoMap } from "./anikoto-map-store";
import { ANIKOTO_API, pickEpisodeEmbedId, type EpisodeEmbed } from "./anikoto";

export type { EpisodeEmbed };

/** Anikoto series id (`id`) for an AniList id (`ani_id`), read from the cached map; null when unknown. */
export async function findAnikotoId(anilistId: number): Promise<number | null> {
  const map = await getAnikotoMap();
  return Object.hasOwn(map, String(anilistId)) ? map[String(anilistId)] : null;
}

/** Episode list of one Anikoto series; null when the API does not know the series. */
async function fetchSeries(anikotoId: number): Promise<unknown | null> {
  let res: Response;
  try {
    res = await fetch(`${ANIKOTO_API}/series/${anikotoId}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
  } catch (error) {
    throw new Error("La API de Anikoto no respondió", { cause: error });
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`La API de Anikoto respondió ${res.status}`);
  return res.json().catch((error) => {
    throw new Error("La API de Anikoto devolvió JSON inválido", { cause: error });
  });
}

/**
 * AniList anime id + episode number → Anikoto episode_embed_id.
 * Null when the anime is not in the Anikoto map or the episode is not in the series.
 * Failures throw (and are not cached), so a temporary outage is retried next request.
 */
export async function getEpisodeEmbed(anilistId: number, episode: number): Promise<EpisodeEmbed | null> {
  "use cache";
  cacheLife("hours");

  const anikotoId = await findAnikotoId(anilistId);
  if (anikotoId == null) return null;

  const series = await fetchSeries(anikotoId);
  const episodeEmbedId = series == null ? null : pickEpisodeEmbedId(series, episode);
  return episodeEmbedId == null ? null : { anikotoId, episodeEmbedId };
}
