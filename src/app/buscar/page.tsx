import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AnimeGrid } from "@/components/AnimeGrid";
import { LoadError } from "@/components/LoadError";
import { SearchSkeleton } from "@/components/Skeletons";
import { searchAnime, type Anime } from "@/lib/anilist";

export const metadata: Metadata = { title: "Buscar" };

type SearchParams = Promise<{ q?: string | string[] }>;

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";

  if (!q) {
    return <AnimeGrid title={<SearchForm q="" />} subtitle="Escribí el título de un anime para buscarlo en AniList." items={[]} />;
  }

  let items: Anime[];
  try {
    items = await searchAnime(q);
  } catch (error) {
    return <LoadError error={error} />;
  }

  return (
    <AnimeGrid
      title={<SearchForm q={q} />}
      subtitle={
        <span aria-live="polite">
          {items.length} {items.length === 1 ? "resultado" : "resultados"} para “{q}” · ordenados por coincidencia
        </span>
      }
      items={items}
      empty={
        <p className="text-muted">
          No encontramos anime para “{q}”. Probá con el título en romaji o en inglés, o{" "}
          <Link href="/" className="text-accent-soft underline">
            volvé al inicio
          </Link>
          .
        </p>
      }
    />
  );
}

function SearchForm({ q }: { q: string }) {
  return (
    <form role="search" action="/buscar" className="flex max-w-2xl gap-3">
      <label htmlFor="page-search" className="sr-only">
        Buscar anime por título
      </label>
      <input
        id="page-search"
        name="q"
        type="search"
        defaultValue={q}
        placeholder="Buscá por título, por ej. Kimetsu no Yaiba"
        className="w-full rounded-lg border border-white/30 bg-surface px-4 py-3 text-lg font-normal text-ink placeholder:text-muted focus:border-accent focus:outline-none"
      />
      <button type="submit" className="rounded-lg bg-accent px-6 text-lg font-bold text-white transition hover:brightness-110 active:scale-97">
        Buscar
      </button>
    </form>
  );
}

