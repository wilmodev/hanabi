import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { getCatalog, getHomeData, getPopular, type Anime } from "@/lib/anilist";
import { siteUrl } from "@/lib/seo";

/** Cap on /anime/{id} entries; the sitemap protocol allows 50k, but we only list what the app already shows. */
const MAX_ANIME = 500;
const POPULAR_PAGES = 5;

const STATIC_ROUTES: { path: string; changeFrequency: "daily" | "weekly" | "yearly"; priority: number }[] = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/series", changeFrequency: "daily", priority: 0.8 },
  { path: "/peliculas", changeFrequency: "weekly", priority: 0.8 },
  { path: "/ovas", changeFrequency: "weekly", priority: 0.6 },
  { path: "/terminos-y-condiciones", changeFrequency: "yearly", priority: 0.2 },
  { path: "/politica-de-privacidad", changeFrequency: "yearly", priority: 0.2 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  const base = siteUrl();
  const now = new Date();

  // Reuse the cached data functions the pages call; a failing source is skipped, never thrown.
  const sources: Promise<Anime[]>[] = [
    getHomeData().then((d) => [...d.trending, ...d.season, ...d.topRated]),
    getCatalog("TV"),
    getCatalog("MOVIE"),
    getCatalog("OVA"),
    ...Array.from({ length: POPULAR_PAGES }, (_, i) => getPopular(i + 1).then((p) => p.items)),
  ];
  const results = await Promise.allSettled(sources);
  // A partial result should not stick for hours: retry soon after an AniList failure.
  if (results.some((r) => r.status === "rejected")) cacheLife("minutes");
  else cacheLife("hours");

  const ids = new Set<number>();
  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    for (const a of r.value) {
      if (ids.size >= MAX_ANIME) break;
      ids.add(a.id);
    }
  }

  return [
    ...STATIC_ROUTES.map((r) => ({
      url: `${base}${r.path}`,
      lastModified: now,
      changeFrequency: r.changeFrequency,
      priority: r.priority,
    })),
    ...[...ids].map((id) => ({
      url: `${base}/anime/${id}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
