import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AnimeGrid } from "@/components/AnimeGrid";
import { LoadError } from "@/components/LoadError";
import { searchAnime, type Anime } from "@/lib/anilist";
import { SearchField } from "./SearchField";
import { SearchResultsSkeleton } from "./SearchResultsSkeleton";

export const metadata: Metadata = { title: "Buscar" };

type SearchParams = Promise<{ q?: string | string[] }>;

const SUGGESTIONS = ["Frieren", "One Piece", "Jujutsu Kaisen", "Kimetsu no Yaiba", "Chainsaw Man", "Spy x Family", "Solo Leveling", "Naruto"];

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<SearchResultsSkeleton />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";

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
          <div className="max-w-2xl animate-rise rounded-2xl border border-white/10 bg-surface/60 p-6 max-sm:p-5">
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
              className="inline-flex h-10 items-center rounded-full border border-white/15 bg-white/8 px-4 text-sm font-semibold text-ink transition-[border-color,background-color,color] duration-200 ease-cine hover:border-accent/70 hover:bg-accent/15 hover:text-accent-soft"
            >
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
