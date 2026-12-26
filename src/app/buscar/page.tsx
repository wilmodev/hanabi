import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AnimeGrid } from "@/components/AnimeGrid";
import { LoadError } from "@/components/LoadError";
import { searchAnime, type Anime } from "@/lib/anilist";
import { SearchField } from "./SearchField";
import { SearchResultsSkeleton } from "./SearchResultsSkeleton";

type SearchParams = Promise<{ q?: string | string[] }>;

function queryOf(raw: string | string[] | undefined): string {
  return (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const q = queryOf((await searchParams).q);
  // Search results are thin, unbounded pages: keep them out of the index but let crawlers follow the links.
  return { title: q ? `Resultados para «${q.slice(0, 80)}»` : "Buscar", robots: { index: false, follow: true } };
}

const SUGGESTIONS = ["Frieren", "One Piece", "Jujutsu Kaisen", "Kimetsu no Yaiba", "Chainsaw Man", "Spy x Family", "Solo Leveling", "Naruto"];

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<SearchResultsSkeleton />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const q = queryOf((await searchParams).q);

  if (!q) {
    return (
      <Layout q="">
        <AnimeGrid
          title="Buscar"
          subtitle="Escribe el título de un anime para buscarlo en AniList."
          items={[]}
          empty={<Suggestions heading="Populares para empezar" />}
        />
      </Layout>
    );
  }

  let items: Anime[];
  try {
    items = await searchAnime(q);
  } catch (error) {
    return <LoadError error={error} />;
  }

  return (
    <Layout q={q}>
      <AnimeGrid
        title={
          <>
            Resultados para <span className="break-words text-accent-soft">«{q}»</span>
          </>
        }
        subtitle={
          <span aria-live="polite">
            {items.length} {items.length === 1 ? "resultado" : "resultados"}
            {items.length > 0 && " · ordenados por coincidencia"}
          </span>
        }
        items={items}
        empty={
          <div className="glass-flat max-w-2xl animate-rise rounded-3xl p-6 max-sm:p-5">
            <p className="text-lg font-bold">No encontramos anime para «{q}»</p>
            <p className="mt-1 text-muted">Revisa la ortografía o prueba con el título en romaji o en inglés.</p>
            <Suggestions heading="O prueba con alguno de estos" className="mt-6" />
            <Link href="/" className="mt-6 inline-block text-sm font-semibold text-accent-soft underline underline-offset-4">
              Volver al inicio
            </Link>
          </div>
        }
      />
    </Layout>
  );
}

/** Search field above the results; the grid's own top padding is trimmed so the two read as one header. */
function Layout({ q, children }: { q: string; children: ReactNode }) {
  return (
    <div className="pt-28 [&>main]:pt-8">
      <div className="px-[4vw]">
        <SearchField q={q} />
      </div>
      {children}
    </div>
  );
}

function Suggestions({ heading, className = "" }: { heading: string; className?: string }) {
  return (
    <section aria-label={heading} className={className}>
      <h2 className="text-sm font-semibold tracking-wide text-muted uppercase">{heading}</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {SUGGESTIONS.map((title) => (
          <li key={title}>
            <Link
              href={`/buscar?q=${encodeURIComponent(title)}`}
              className="chip inline-flex h-10 items-center px-4 font-semibold transition-[background-color,color,box-shadow] duration-200 ease-cine hover:text-accent-soft"
            >
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
