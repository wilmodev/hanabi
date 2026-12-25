import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EpisodeCard } from "@/components/EpisodeCard";
import { LoadError } from "@/components/LoadError";
import { MyListButton } from "@/components/MyListButton";
import { DetailSkeleton } from "@/components/Skeletons";
import { getAnimeDetail, getSeasons, toCard, type AnimeDetail, type SeasonSummary } from "@/lib/anilist";
import { displayTitle, formatLabel, statusLabel, translateGenre } from "@/lib/format";
import { seasonLabel } from "@/lib/seasons";

type Params = Promise<{ id: string }>;

export default function Page({ params }: { params: Params }) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: Params }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  let anime: AnimeDetail | null;
  let seasons: SeasonSummary[];
  try {
    [anime, seasons] = await Promise.all([getAnimeDetail(id), getSeasons(id).catch(() => [])]);
  } catch (error) {
    return <LoadError error={error} />;
  }
  if (!anime) notFound();

  const title = displayTitle(anime.title);
  const episodes = anime.episodeList;
  const aired = episodes.filter((e) => e.aired).length;
  const seasonIndex = seasons.findIndex((s) => s.id === anime.id);
  const seasonIds = new Set(seasons.map((s) => s.id));
  const related = anime.relations.edges.filter(
    (e) => e.node.type === "ANIME" && !seasonIds.has(e.node.id) && ["MOVIE", "OVA", "SPECIAL", "ONA", "TV"].includes(e.node.format ?? ""),
  );
  const fallbackThumb = anime.bannerImage ?? anime.coverImage.extraLarge;

  return (
    <main id="contenido">
      {/* Header: blurred ambience + sharp cover, same language as the home hero */}
      <section className="relative overflow-hidden" style={{ backgroundColor: anime.coverImage.color ?? undefined }}>
        <Image src={fallbackThumb} alt="" fill priority sizes="100vw" quality={50} className="scale-110 object-cover blur-md brightness-[.45]" />
        <div className="absolute inset-0 bg-linear-to-t from-bg via-bg/50 to-bg/30" />
        <div className="relative mx-[4vw] flex items-end gap-8 pt-28 pb-10 max-md:flex-col max-md:items-center max-md:gap-5 max-md:pt-22 max-md:text-center">
          <div
            className="relative aspect-2/3 w-[clamp(140px,40vw,230px)] shrink-0 animate-poster-in overflow-hidden rounded-xl shadow-[0_30px_60px_-12px_#000e,0_0_0_1px_#ffffff1a]"
            style={{ backgroundColor: anime.coverImage.color ?? "#15151d" }}
          >
            <Image src={anime.coverImage.extraLarge} alt={`Portada de ${title}`} fill priority sizes="230px" className="object-cover" />
          </div>
          <div className="max-w-3xl *:animate-rise">
            <p className="text-[13px] font-bold tracking-[0.12em] text-accent-soft uppercase">
              {statusLabel(anime.status)}
              {anime.studios.nodes[0] && ` · ${anime.studios.nodes[0].name}`}
            </p>
            <h1 className="mt-2 mb-3 text-[clamp(26px,4.4vw,56px)] leading-[1.05] font-black text-balance [animation-delay:80ms]">{title}</h1>
            <div className="mb-4 flex flex-wrap gap-3 text-[15px] text-muted [animation-delay:160ms] max-md:justify-center max-md:text-sm">
              {anime.averageScore != null && <span className="font-bold text-match">{anime.averageScore}% puntuación</span>}
              {anime.seasonYear && <span>{anime.seasonYear}</span>}
              <span>{formatLabel(anime.format, anime.episodes)}</span>
            </div>
            <ul aria-label="Géneros" className="mb-6 flex flex-wrap gap-2 [animation-delay:240ms] max-md:justify-center">
              {anime.genres.map((g) => (
                <li key={g} className="rounded-full border border-white/30 bg-black/30 px-3 py-1 text-sm text-[#e2e2ea] max-md:text-xs">
                  {translateGenre(g)}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3 [animation-delay:320ms] max-md:justify-center">
              <Link
                href={`/ver/${anime.id}`}
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3 font-bold text-white transition hover:-translate-y-0.5 hover:brightness-110 active:scale-97"
              >
                ▶ Tráiler
              </Link>
              <MyListButton anime={toCard(anime)} />
              <a href={anime.siteUrl} className="inline-flex items-center gap-2 rounded-lg bg-[#6d6d7a]/60 px-5 py-3 font-bold transition hover:-translate-y-0.5">
                Ver en AniList ↗
              </a>
            </div>
          </div>
        </div>
      </section>

      {seasons.length > 1 && (
        <nav aria-label="Temporadas" className="sticky top-[68px] z-20 border-b border-white/10 bg-bg/95 backdrop-blur-md">
          <ul className="no-scrollbar mx-[4vw] flex gap-2 overflow-x-auto py-3">
            {seasons.map((s, i) => {
              const active = s.id === anime.id;
              return (
                <li key={s.id} className="shrink-0">
                  <Link
                    href={`/anime/${s.id}`}
                    aria-current={active ? "page" : undefined}
                    className="flex flex-col rounded-lg border border-white/15 px-4 py-2 transition duration-200 ease-cine hover:-translate-y-0.5 hover:border-white/50 aria-[current=page]:border-accent aria-[current=page]:bg-accent/15"
                  >
                    <span className="font-bold">{seasonLabel(i)}</span>
                    <span className="text-xs text-muted">
                      {[s.seasonYear, s.episodes ? `${s.episodes} ep.` : statusLabel(s.status)].filter(Boolean).join(" · ")}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <section aria-labelledby="episodios" className="mx-[4vw] py-10">
        <div className="mb-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 id="episodios" className="text-[24px] font-extrabold">
            {seasonIndex >= 0 && seasons.length > 1 ? `Episodios · ${seasonLabel(seasonIndex)}` : "Episodios"}
          </h2>
          {episodes.length > 0 && (
            <p className="text-sm text-muted">
              {aired === episodes.length ? `${aired} ${aired === 1 ? "episodio" : "episodios"}` : `${aired} de ${episodes.length} emitidos`}
            </p>
          )}
        </div>
        {episodes.length === 0 ? (
          <p className="rounded-lg bg-surface p-6 text-muted">Todavía no hay episodios anunciados para {title}.</p>
        ) : (
          <ol className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-4 gap-y-6 max-sm:grid-cols-1">
            {episodes.map((e, i) => (
              <li key={e.number} className="animate-rise" style={{ animationDelay: `${Math.min(i, 12) * 35}ms` }}>
                <EpisodeCard animeId={anime.id} episode={e} fallbackThumb={fallbackThumb} animeTitle={title} />
              </li>
            ))}
          </ol>
        )}
      </section>

      {related.length > 0 && (
        <section aria-labelledby="relacionados" className="mx-[4vw] pb-12">
          <h2 id="relacionados" className="mb-5 text-[24px] font-extrabold">
            Películas, OVAs y especiales
          </h2>
          <ul className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {related.map(({ node }) => (
              <li key={node.id} className="w-[150px] shrink-0">
                <Link href={`/anime/${node.id}`} className="group block">
                  <div className="relative aspect-2/3 overflow-hidden rounded-lg" style={{ backgroundColor: node.coverImage.color ?? "#15151d" }}>
                    <Image src={node.coverImage.large} alt="" fill sizes="150px" className="object-cover transition-transform duration-500 ease-cine group-hover:scale-105" />
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm font-bold">{displayTitle(node.title)}</p>
                  <p className="text-xs text-muted">{[formatLabel(node.format, null), node.seasonYear].filter(Boolean).join(" · ")}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

