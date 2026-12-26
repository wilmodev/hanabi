import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BannerAd } from "@/components/ads/BannerAd";
import { EpisodeCard } from "@/components/EpisodeCard";
import { LoadError } from "@/components/LoadError";
import { MyListButton } from "@/components/MyListButton";
import { DetailSkeleton, EpisodesSkeleton, RelatedSkeleton, SeasonsNavSkeleton } from "@/components/Skeletons";
import { getAnimeDetail, getEpisodeListWithThumbnails, getSeasons, toCard, type AnimeDetail, type SeasonSummary } from "@/lib/anilist";
import { cleanDescription, displayTitle, formatLabel, statusLabel, translateGenre } from "@/lib/format";
import { seasonLabel, seasonPageTitle, type Episode } from "@/lib/seasons";
import { buildKeywords, descriptionOrFallback, fallbackDescription, socialMeta } from "@/lib/seo";

type Params = Promise<{ id: string }>;
type RelatedEdge = AnimeDetail["relations"]["edges"][number];

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return {};
  // Same cached calls as the page, so this costs no extra AniList request.
  const [anime, seasons] = await Promise.all([getAnimeDetail(id).catch(() => null), loadSeasons(id)]);
  if (!anime) return {};
  const name = displayTitle(anime.title);
  const title = seasonPageTitle(name, seasons.findIndex((s) => s.id === anime.id), seasons.length);
  const description = descriptionOrFallback(
    cleanDescription(anime.description).join(" "),
    fallbackDescription(name, anime.seasonYear, formatLabel(anime.format, null)),
  );
  const path = `/anime/${anime.id}`;
  return {
    title,
    description,
    keywords: buildKeywords([name, anime.title.romaji, anime.title.english, ...anime.genres.map(translateGenre), "anime"]),
    alternates: { canonical: path },
    ...socialMeta({
      type: "video.tv_show",
      title: `${title} · Hanabi`,
      description,
      path,
      image: { url: anime.coverImage.extraLarge ?? anime.bannerImage, alt: `Portada de ${name}` },
    }),
  };
}

/** Seasons are best-effort: a failed chain walk just hides the nav and the season label. */
function loadSeasons(id: number): Promise<SeasonSummary[]> {
  return getSeasons(id).catch(() => []);
}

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

  // Only the header waits for AniList's detail; seasons, episodes and related stream in below it.
  let anime: AnimeDetail | null;
  try {
    anime = await getAnimeDetail(id);
  } catch (error) {
    return <LoadError error={error} />;
  }
  if (!anime) notFound();

  const title = displayTitle(anime.title);
  // Related candidates before excluding seasons; with none, the section never renders.
  const relatedCandidates = anime.relations.edges.filter(
    (e) => e.node.type === "ANIME" && ["MOVIE", "OVA", "SPECIAL", "ONA", "TV"].includes(e.node.format ?? ""),
  );
  const synopsis = cleanDescription(anime.description);
  const fallbackThumb = anime.bannerImage ?? anime.coverImage.extraLarge;

  return (
    <main id="contenido">
      {/* Header: blurred ambience + sharp cover, same language as the home hero */}
      <section className="relative overflow-hidden" style={{ backgroundColor: anime.coverImage.color ?? undefined }}>
        <Image src={fallbackThumb} alt="" fill priority sizes="100vw" quality={50} className="scale-110 object-cover blur-md brightness-[.45]" />
        <div className="absolute inset-0 bg-linear-to-t from-bg via-bg/50 to-bg/30" />
        <div className="relative mx-[4vw] flex items-end gap-8 pt-28 pb-10 max-md:flex-col max-md:items-center max-md:gap-5 max-md:pt-22 max-md:text-center">
          <div
            className="relative aspect-2/3 w-[clamp(140px,40vw,230px)] shrink-0 animate-poster-in overflow-hidden rounded-xl shadow-[0_30px_60px_-12px_#000e,0_0_0_1px_#ffffff26]"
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
                <li key={g} className="chip [--g-dim:0.3] max-md:text-xs">
                  {translateGenre(g)}
                </li>
              ))}
            </ul>
            {synopsis.length > 0 && (
              <p lang="en" className="mb-6 line-clamp-4 max-w-2xl text-[15px] leading-relaxed text-[#d6d6de] [animation-delay:280ms] max-md:text-sm">
                {synopsis.join(" ")}
              </p>
            )}
            <div className="flex flex-wrap gap-3 [animation-delay:320ms] max-md:justify-center">
              <Link
                href={`/ver/${anime.id}`}
                className="btn-accent"
              >
                ▶ Tráiler
              </Link>
              <MyListButton anime={toCard(anime)} />
              <a href={anime.siteUrl} className="btn-glass [--g-dim:0.3]">
                Ver en AniList ↗
              </a>
            </div>
          </div>
        </div>
      </section>

      <Suspense fallback={<SeasonsNavSkeleton />}>
        <SeasonsNav id={id} animeId={anime.id} />
      </Suspense>

      <Suspense fallback={<EpisodesSkeleton />}>
        <Episodes id={id} animeId={anime.id} title={title} fallbackThumb={fallbackThumb} baseEpisodes={anime.episodeList} />
      </Suspense>

      <BannerAd className="mx-[4vw]" />

      {relatedCandidates.length > 0 && (
        <Suspense fallback={<RelatedSkeleton />}>
          <Related id={id} candidates={relatedCandidates} />
        </Suspense>
      )}
    </main>
  );
}

async function SeasonsNav({ id, animeId }: { id: number; animeId: number }) {
  const seasons = await loadSeasons(id);
  if (seasons.length <= 1) return null;
  return (
    <nav aria-label="Temporadas" className="glass-strong sticky top-[68px] z-20">
      <ul className="no-scrollbar mx-[4vw] flex gap-2 overflow-x-auto py-3">
        {seasons.map((s, i) => {
          const active = s.id === animeId;
          return (
            <li key={s.id} className="shrink-0">
              <Link
                href={`/anime/${s.id}`}
                aria-current={active ? "page" : undefined}
                className="glass-pill flex flex-col rounded-2xl px-4 py-2 transition-[translate,background-color,box-shadow] duration-200 ease-cine hover:-translate-y-0.5 aria-[current=page]:bg-white/22 aria-[current=page]:[--g-ring:0_0_0_1.5px_var(--color-accent)]"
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
  );
}

async function Episodes({
  id,
  animeId,
  title,
  fallbackThumb,
  baseEpisodes,
}: {
  id: number;
  animeId: number;
  title: string;
  fallbackThumb: string;
  /** AniList-only list already loaded by the header: shown when the thumbnail lookup fails. */
  baseEpisodes: Episode[];
}) {
  const [withThumbs, seasons] = await Promise.all([getEpisodeListWithThumbnails(id).catch((error) => {
      console.error("Episode thumbnail lookup failed", error);
      return null;
    }), loadSeasons(id)]);
  const episodes = withThumbs ?? baseEpisodes;
  const aired = episodes.filter((e) => e.aired).length;
  const seasonIndex = seasons.findIndex((s) => s.id === animeId);

  return (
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
        <p className="glass-flat rounded-2xl p-6 text-muted">Todavía no hay episodios anunciados para {title}.</p>
      ) : (
        <ol className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-4 gap-y-6 max-sm:grid-cols-1">
          {episodes.map((e, i) => (
            <li key={e.number} className="animate-rise" style={{ animationDelay: `${Math.min(i, 12) * 35}ms` }}>
              <EpisodeCard animeId={animeId} episode={e} fallbackThumb={fallbackThumb} animeTitle={title} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

async function Related({ id, candidates }: { id: number; candidates: RelatedEdge[] }) {
  const seasonIds = new Set((await loadSeasons(id)).map((s) => s.id));
  const related = candidates.filter((e) => !seasonIds.has(e.node.id));
  if (related.length === 0) return null;

  return (
    <section aria-labelledby="relacionados" className="mx-[4vw] pb-12">
      <h2 id="relacionados" className="mb-5 text-[24px] font-extrabold">
        Películas, OVAs y especiales
      </h2>
      <ul className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
        {related.map(({ node }) => (
          <li key={node.id} className="w-[150px] shrink-0">
            <Link href={`/anime/${node.id}`} className="group block">
              <div className="relative aspect-2/3 overflow-hidden rounded-xl" style={{ backgroundColor: node.coverImage.color ?? "#15151d" }}>
                <Image src={node.coverImage.large} alt="" fill sizes="150px" className="object-cover transition-transform duration-500 ease-cine group-hover:scale-105" />
              </div>
              <p className="mt-2 line-clamp-2 text-sm font-bold">{displayTitle(node.title)}</p>
              <p className="text-xs text-muted">{[formatLabel(node.format, null), node.seasonYear].filter(Boolean).join(" · ")}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
