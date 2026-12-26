import type { Metadata } from "next";
import { CatalogPage } from "@/components/CatalogPage";
import { socialMeta } from "@/lib/seo";

const DESCRIPTION = "OVAs de anime: los episodios especiales más populares de AniList, con su ficha en Hanabi.";

export const metadata: Metadata = {
  title: "OVAs",
  description: DESCRIPTION,
  alternates: { canonical: "/ovas" },
  ...socialMeta({ type: "website", title: "OVAs · Hanabi", description: DESCRIPTION, path: "/ovas" }),
};

export default function Page() {
  return <CatalogPage format="OVA" title="OVAs" />;
}
