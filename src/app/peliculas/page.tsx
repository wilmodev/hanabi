import type { Metadata } from "next";
import { CatalogPage } from "@/components/CatalogPage";
import { socialMeta } from "@/lib/seo";

const DESCRIPTION = "Películas de anime: las más populares de AniList, con tráiler y ficha completa en Hanabi.";

export const metadata: Metadata = {
  title: "Películas",
  description: DESCRIPTION,
  alternates: { canonical: "/peliculas" },
  ...socialMeta({ type: "website", title: "Películas · Hanabi", description: DESCRIPTION, path: "/peliculas" }),
};

export default function Page() {
  return <CatalogPage format="MOVIE" title="Películas" />;
}
