import { cacheLife } from "next/cache";
import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";
import { ANIKOTO_API, pickAnikotoId, pickEpisodeEmbedId, type EpisodeEmbed } from "./anikoto";

export type { EpisodeEmbed };

const globalForDb = globalThis as typeof globalThis & { animesdbPool?: Pool };

/** One pool per process (dev hot reload would otherwise open a new one per edit). */
function pool(): Pool {
  globalForDb.animesdbPool ??= mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME || "animesdb",
    connectionLimit: 5,
  });
  return globalForDb.animesdbPool;
}

/** Anikoto series id (`anime.id`) for an AniList id (`anime.ani_id`); see pickAnikotoId for duplicates. */
export async function findAnikotoId(anilistId: number): Promise<number | null> {
  try {
    const [rows] = await pool().query<RowDataPacket[]>(
      "SELECT id, title FROM anime WHERE ani_id = ?",
      [anilistId],
    );
    return pickAnikotoId(rows.map((r) => ({ id: Number(r.id), title: String(r.title) })));
  } catch (error) {
    throw new Error("No se pudo consultar animesdb", { cause: error });
  }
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
 * Null when the anime is not in animesdb or the episode is not in the series.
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
