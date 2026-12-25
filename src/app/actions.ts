"use server";

import { getAnimeDetail, getPopular, type PopularPage } from "@/lib/anilist";
import { cleanDescription } from "@/lib/format";

export async function loadPopularPage(page: number): Promise<PopularPage> {
  // Bound the input: it comes from the client.
  const safePage = Number.isInteger(page) && page >= 1 && page <= 200 ? page : 1;
  return getPopular(safePage);
}

/** Synopsis paragraphs for the "Más info" modal; reuses the cached detail query. */
export async function loadDescription(id: number): Promise<string[]> {
  if (!Number.isInteger(id) || id <= 0) return [];
  const anime = await getAnimeDetail(id).catch(() => null);
  return cleanDescription(anime?.description ?? null);
}
