"use server";

import { getPopular, type PopularPage } from "@/lib/anilist";

export async function loadPopularPage(page: number): Promise<PopularPage> {
  // Bound the input: it comes from the client.
  const safePage = Number.isInteger(page) && page >= 1 && page <= 200 ? page : 1;
  return getPopular(safePage);
}
