import type { Metadata } from "next";
import { CatalogPage } from "@/components/CatalogPage";

export const metadata: Metadata = { title: "Series" };

export default function Page() {
  return <CatalogPage format="TV" title="Series" />;
}
