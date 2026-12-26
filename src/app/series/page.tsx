import type { Metadata } from "next";
import { CatalogPage } from "@/components/CatalogPage";
import { socialMeta } from "@/lib/seo";

const DESCRIPTION = "Series de anime: las más populares de AniList, con sus temporadas y episodios en Hanabi.";

export const metadata: Metadata = {
  title: "Series",
  description: DESCRIPTION,
  alternates: { canonical: "/series" },
  ...socialMeta({ type: "website", title: "Series · Hanabi", description: DESCRIPTION, path: "/series" }),
};

export default function Page() {
  return <CatalogPage format="TV" title="Series" />;
}
