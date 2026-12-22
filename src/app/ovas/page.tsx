import type { Metadata } from "next";
import { CatalogPage } from "@/components/CatalogPage";

export const metadata: Metadata = { title: "OVAs" };

export default function Page() {
  return <CatalogPage format="OVA" title="OVAs" />;
}
