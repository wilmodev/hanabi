"use client";

import { useState, useTransition } from "react";
import { loadPopularPage } from "@/app/actions";
import type { Anime, PopularPage } from "@/lib/anilist";
import { AnimeCard } from "./AnimeCard";
import { CardGridSkeleton } from "./Skeletons";

type Props = { initial: PopularPage };

/** "Todos los animes": all-time popular grid with incremental "Cargar más". */
export function AllAnime({ initial }: Props) {
  const [items, setItems] = useState<Anime[]>(initial.items);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(initial.hasNextPage);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  // Index where the latest batch starts, so only new cards animate in.
  const [batchStart, setBatchStart] = useState(0);

  const loadMore = () => {
    setFailed(false);
    startTransition(async () => {
      try {
        const next = await loadPopularPage(page + 1);
        const seen = new Set(items.map((a) => a.id));
        setBatchStart(items.length);
        setItems([...items, ...next.items.filter((a) => !seen.has(a.id))]);
        setPage((p) => p + 1);
        setHasNext(next.hasNextPage);
      } catch {
        setFailed(true);
      }
    });
  };

  return (
    <section aria-labelledby="todos" className="px-[4vw] pt-6 pb-10">
      <h2 id="todos" className="text-[21px] font-extrabold">
        Todos los animes
      </h2>
      <p className="mt-1 text-sm text-muted">Los más populares de todos los tiempos en AniList</p>

      <ul aria-busy={pending} className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-x-3 gap-y-24 pb-20 max-md:grid-cols-2 max-md:gap-y-6">
        {items.map((a, i) => (
          <li
            key={a.id}
            // z-index lives on the <li>: the entrance animation makes each item its own stacking context,
            // so the card's hover:z-10 alone could not lift the expanded panel above the next row.
            className={`relative hover:z-20 focus-within:z-20 ${i >= batchStart && batchStart > 0 ? "animate-rise" : ""}`}
            style={i >= batchStart && batchStart > 0 ? { animationDelay: `${(i - batchStart) * 40}ms` } : undefined}
          >
            <AnimeCard anime={a} layout="grid" />
          </li>
        ))}
        {pending && <CardGridSkeleton count={8} />}
      </ul>

      <div className="flex flex-col items-center gap-3" aria-live="polite">
        {failed && (
          <p role="alert" className="text-accent-soft">
            No pudimos cargar más animes. Revisa tu conexión y prueba de nuevo.
          </p>
        )}
        {hasNext ? (
          <button
            type="button"
            onClick={loadMore}
            disabled={pending}
            className="btn-glass px-8 disabled:cursor-wait disabled:opacity-60"
          >
            {pending ? "Cargando…" : failed ? "Reintentar" : "Cargar más"}
          </button>
        ) : (
          <p className="text-sm text-muted">Llegaste al final del catálogo. ¡Mira todo eso! 🎆</p>
        )}
      </div>
    </section>
  );
}
