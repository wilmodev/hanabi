import { getCatalog, type Anime, type CatalogFormat } from "@/lib/anilist";
import { AnimeGrid } from "./AnimeGrid";
import { LoadError } from "./LoadError";

export async function CatalogPage({ format, title }: { format: CatalogFormat; title: string }) {
  let items: Anime[];
  try {
    items = await getCatalog(format);
  } catch (error) {
    return <LoadError error={error} />;
  }
  return <AnimeGrid title={title} subtitle={`Los ${items.length} más populares en AniList`} items={items} />;
}
