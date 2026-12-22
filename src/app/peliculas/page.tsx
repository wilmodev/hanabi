import type { Metadata } from "next";
import { CatalogPage } from "@/components/CatalogPage";

export const metadata: Metadata = { title: "Películas" };

export default function Page() {
  return <CatalogPage format="MOVIE" title="Películas" />;
}
