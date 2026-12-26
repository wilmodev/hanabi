import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackButton } from "@/components/BackButton";
import { LoadError } from "@/components/LoadError";
import { MyListButton } from "@/components/MyListButton";
import { Synopsis } from "../Synopsis";
import { PlayerSkeleton } from "@/components/Skeletons";
import { TrailerPlayer } from "@/components/TrailerPlayer";
import { getAnimeDetail, toCard, type AnimeDetail } from "@/lib/anilist";
import { cleanDescription, displayTitle, formatLabel, statusLabel, translateGenre } from "@/lib/format";
import { buildKeywords, descriptionOrFallback, fallbackDescription, socialMeta } from "@/lib/seo";
import { trailerEmbedUrl } from "@/lib/trailer";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return {};
  // Same cached call as the page, so this costs no extra AniList request.
  const anime = await getAnimeDetail(id).catch(() => null);
  if (!anime) return {};
  const name = displayTitle(anime.title);
  const title = `Tráiler · ${name}`;
  const description = descriptionOrFallback(
    cleanDescription(anime.description).join(" "),
    fallbackDescription(name, anime.seasonYear, formatLabel(anime.format, null)),
  );
  const path = `/ver/${anime.id}`;
  return {
    title,
    description,
    keywords: buildKeywords([name, anime.title.romaji, anime.title.english, "tráiler", ...anime.genres.map(translateGenre), "anime"]),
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

export default function Page({ params }: { params: Params }) {
  return (
    <Suspense fallback={<PlayerSkeleton />}>
      <Player params={params} />
    </Suspense>
  );
}

async function Player({ params }: { params: Params }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  let anime: AnimeDetail | null;
  try {
    anime = await getAnimeDetail(id);
  } catch (error) {
    return <LoadError error={error} />;
  }
  if (!anime) notFound();

  const title = displayTitle(anime.title);
  const embed = trailerEmbedUrl(anime.trailer);

  return (
    <main id="contenido" className="bg-black pt-17 max-lg:pt-14">
      <div className="mx-auto max-w-[min(1400px,calc((100vh-140px)*16/9))]">
        <div className="flex items-center gap-3 px-[4vw] py-3 md:px-4">
          <BackButton fallbackHref={`/anime/${anime.id}`} />
          <p className="truncate text-sm text-muted">
            Tráiler · <span className="font-semibold text-ink">{title}</span>
          </p>
        </div>

        {embed ? (
          <div className="relative aspect-video w-full animate-pop overflow-hidden bg-black md:rounded-2xl">
            <TrailerPlayer src={embed} title={`Tráiler de ${title}`} />
          </div>
        ) : (
          <NoTrailer anime={anime} title={title} />
        )}
      </div>

      <section className="bg-bg">
        <div className="mx-auto flex max-w-[1400px] gap-6 px-[4vw] py-8 md:px-4 max-md:flex-col">
          <div className="relative hidden aspect-2/3 w-32 shrink-0 overflow-hidden rounded-xl shadow-[0_0_0_1px_#ffffff26] md:block" style={{ backgroundColor: anime.coverImage.color ?? "#15151d" }}>
            <Image src={anime.coverImage.large} alt="" fill sizes="128px" className="object-cover" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="text-[clamp(22px,3vw,36px)] leading-tight font-black">{title}</h1>
            <div className="mt-2 flex flex-wrap gap-3 text-sm text-muted">
              {anime.averageScore != null && <span className="font-bold text-match">{anime.averageScore}% puntuación</span>}
              <span>{statusLabel(anime.status)}</span>
              {anime.seasonYear && <span>{anime.seasonYear}</span>}
              <span>{formatLabel(anime.format, anime.episodes)}</span>
              {anime.studios.nodes[0] && <span>{anime.studios.nodes[0].name}</span>}
            </div>
            <ul aria-label="Géneros" className="mt-3 flex flex-wrap gap-2">
              {anime.genres.map((g) => (
                <li key={g} className="chip text-xs">
                  {translateGenre(g)}
                </li>
              ))}
            </ul>
            <Synopsis paragraphs={cleanDescription(anime.description)} />
            <div className="mt-5 grid grid-cols-2 gap-3 max-md:order-1 max-md:mt-4 max-md:mb-5 md:flex md:flex-wrap">
              <Link
                href={`/anime/${anime.id}`}
                className="btn-primary max-md:min-h-12 max-md:px-3 max-md:text-center max-md:text-sm max-md:leading-tight"
              >
                Temporadas y episodios
              </Link>
              <MyListButton anime={toCard(anime)} className="max-md:min-h-12 max-md:px-3 max-md:text-center max-md:text-sm max-md:leading-tight" />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function NoTrailer({ anime, title }: { anime: AnimeDetail; title: string }) {
  return (
    <div className="relative grid aspect-video w-full place-items-center overflow-hidden max-md:aspect-auto max-md:min-h-[56.25vw] max-md:py-6 md:rounded-2xl" style={{ backgroundColor: anime.coverImage.color ?? "#15151d" }}>
      <Image src={anime.bannerImage ?? anime.coverImage.extraLarge} alt="" fill sizes="100vw" quality={40} className="scale-110 object-cover blur-md brightness-[.35]" />
      <div className="glass-strong relative mx-4 animate-rise rounded-3xl px-8 py-7 text-center max-sm:px-5">
        <p className="text-5xl" aria-hidden="true">
          🎞️
        </p>
        <h2 className="mt-3 text-xl font-black md:text-2xl">{title} no tiene tráiler disponible</h2>
        <p className="mt-2 text-sm text-[#d6d6de]">AniList no tiene un tráiler cargado para este anime.</p>
        <Link href={`/anime/${anime.id}`} className="btn-primary mt-5">
          Ver episodios
        </Link>
      </div>
    </div>
  );
}
