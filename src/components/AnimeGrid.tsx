import type { ReactNode } from "react";
import type { Anime } from "@/lib/anilist";
import { AnimeCard } from "./AnimeCard";

type Props = { title: ReactNode; subtitle?: ReactNode; items: Anime[]; empty?: ReactNode };

/** Page layout for catalog, search and "Mi lista": heading plus a responsive card grid. */
export function AnimeGrid({ title, subtitle, items, empty }: Props) {
  return (
    <main id="contenido" className="px-[4vw] pt-28 pb-16">
      <h1 className="text-[clamp(28px,3.4vw,44px)] font-black">{title}</h1>
      {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      {items.length === 0 ? (
        <div className="mt-10">{empty}</div>
      ) : (
        <ul className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-x-3 gap-y-24 pb-20 max-md:grid-cols-2 max-md:gap-y-6">
          {items.map((a) => (
            <li key={a.id} className="relative hover:z-20 focus-within:z-20">
              <AnimeCard anime={a} layout="grid" />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
