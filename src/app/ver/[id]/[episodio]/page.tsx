import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackButton } from "@/components/BackButton";
import { EpisodeEmbed } from "@/components/EpisodeEmbed";
import { LoadError } from "@/components/LoadError";
import { MyListButton } from "@/components/MyListButton";
import { PlayerSkeleton } from "@/components/Skeletons";
import { getAnimeDetail, toCard, type AnimeDetail } from "@/lib/anilist";
import { getEpisodeEmbed } from "@/lib/anikoto-server";
import { episodeNav, officialEpisodeUrl, parseEpisodeParam } from "@/lib/episodes";
import { cleanDescription, displayTitle, formatLabel, statusLabel } from "@/lib/format";
import { megaplayCandidates, parseLang } from "@/lib/megaplay";
import { episodePageTitle } from "@/lib/seasons";

type Params = Promise<{ id: string; episodio: string }>;
type Search = Promise<{ lang?: string | string[] }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const raw = await params;
  const id = Number(raw.id);
  const number = parseEpisodeParam(raw.episodio);
  if (!Number.isInteger(id) || id <= 0 || number == null) return {};
  const anime = await getAnimeDetail(id).catch(() => null);
  if (!anime) return {};
  return { title: episodePageTitle(displayTitle(anime.title), number) };
}

export default function Page({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  return (
    <Suspense fallback={<PlayerSkeleton label="Cargando el episodio…" />}>
      <EpisodePlayer params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EpisodePlayer({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const raw = await params;
  const id = Number(raw.id);
  const number = parseEpisodeParam(raw.episodio);
  if (!Number.isInteger(id) || id <= 0 || number == null) notFound();

  const lang = parseLang((await searchParams).lang);

  let anime: AnimeDetail | null;
  try {
    anime = await getAnimeDetail(id);
  } catch (error) {
    return <LoadError error={error} />;
  }
  if (!anime) notFound();

  const nav = episodeNav(anime.episodeList, number);
  if (!nav) notFound();

  const title = displayTitle(anime.title);
  const label = `Episodio ${number}`;
  const official = officialEpisodeUrl(nav.episode);
  const site = nav.episode.site ?? "la plataforma oficial";
  const aired = anime.episodeList.filter((e) => e.aired);

  // Anikoto episode_embed_id from animesdb + anikotoapi; on a miss or an outage the /mal/ source remains.
  const embed = nav.episode.aired
    ? await getEpisodeEmbed(anime.id, number).catch((error) => {
        console.error("Anikoto lookup failed", error);
        return null;
      })
    : null;

  const candidates = megaplayCandidates({
    episode: number,
    lang,
    embedId: embed?.episodeEmbedId,
    malId: anime.idMal,
  });

  return (
    <main id="contenido" className="bg-black pt-17 max-lg:pt-14">
      <div className="mx-auto max-w-[min(1400px,calc((100vh-140px)*16/9))]">
        <div className="flex items-center gap-3 px-[4vw] py-3 md:px-4">
          <BackButton fallbackHref={`/anime/${anime.id}`} />
          <p className="truncate text-sm text-muted">
            {label} · <span className="font-semibold text-ink">{title}</span>
          </p>
        </div>

        {!nav.episode.aired ? (
          <Backdrop anime={anime}>
            <span className="rounded bg-black/75 px-2 py-0.5 text-xs font-extrabold">
              EP {number}
            </span>
            <h2 className="mt-3 text-xl font-black md:text-3xl">
              {label} de {title}
            </h2>
            <p className="mt-2 text-sm text-[#d6d6de]">
              Este episodio todavía no se ha emitido.
            </p>
            <Link
              href={`/anime/${anime.id}`}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 font-bold text-black transition hover:-translate-y-0.5 hover:bg-[#ffd6e2]"
            >
              Ver la ficha del anime
            </Link>
          </Backdrop>
        ) : candidates.length === 0 ? (
          <Backdrop anime={anime}>
            <span className="rounded bg-black/75 px-2 py-0.5 text-xs font-extrabold">
              EP {number}
            </span>
            <h2 className="mt-3 text-xl font-black md:text-3xl">
              Sin servidor para el episodio {number}
            </h2>
            <p className="mt-2 text-sm text-[#d6d6de]">
              Todavía no hay una fuente asignada a este episodio.
            </p>
            {official && (
              <a
                href={official}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 font-bold text-black transition hover:-translate-y-0.5 hover:bg-[#ffd6e2]"
              >
                Ver en {site}
              </a>
            )}
          </Backdrop>
        ) : (
          <div className="relative aspect-video w-full animate-pop overflow-hidden bg-black md:rounded-xl">
            <EpisodeEmbed
              candidates={candidates}
              title={`${label} de ${title}`}
              nextHref={nav.next != null ? `/ver/${anime.id}/${nav.next}${lang === "dub" ? "?lang=dub" : ""}` : undefined}
              nextLabel={nav.next != null ? `Episodio ${nav.next}` : undefined}
              officialHref={official ?? undefined}
              officialSite={site}
            />
          </div>
        )}

        {nav.episode.aired && (
          <div className="flex flex-wrap items-center gap-2 px-[4vw] py-3 md:px-4">
            {(["sub", "dub"] as const).map((l) => (
              <Link
                key={l}
                href={`/ver/${anime.id}/${number}?lang=${l}`}
                scroll={false}
                aria-current={lang === l ? "true" : undefined}
                className={`rounded-lg px-3 py-1.5 text-sm font-bold transition ${
                  lang === l
                    ? "bg-white text-black"
                    : "border border-white/25 hover:bg-white/10"
                }`}
              >
                {l === "sub" ? "Subtitulado" : "Doblado"}
              </Link>
            ))}
            {official && (
              <a
                href={official}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto text-sm font-bold text-muted underline underline-offset-4 hover:text-ink"
              >
                También en {site}
              </a>
            )}
          </div>
        )}
      </div>

      <section className="bg-bg">
        <div className="mx-auto max-w-350 px-[4vw] py-8 md:px-4">
          <div className="flex gap-6 max-md:flex-col">
            <div
              className="relative hidden aspect-2/3 w-32 shrink-0 overflow-hidden rounded-lg md:block"
              style={{ backgroundColor: anime.coverImage.color ?? "#15151d" }}
            >
              <Image
                src={anime.coverImage.large}
                alt=""
                fill
                sizes="128px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-match">{label}</p>
              <h1 className="text-[clamp(22px,3vw,36px)] leading-tight font-black">
                {title}
              </h1>
              <div className="mt-2 flex flex-wrap gap-3 text-sm text-muted">
                <span>{statusLabel(anime.status)}</span>
                {anime.seasonYear && <span>{anime.seasonYear}</span>}
                <span>{formatLabel(anime.format, anime.episodes)}</span>
              </div>
              {cleanDescription(anime.description).map((p, i) => (
                <p key={i} lang="en" className="mt-3 max-w-3xl text-[15px] leading-relaxed text-[#d6d6de]">
                  {p}
                </p>
              ))}
              <nav
                aria-label="Navegación entre episodios"
                className="mt-5 flex flex-wrap gap-3"
              >
                {nav.prev != null && (
                  <Link
                    href={`/ver/${anime.id}/${nav.prev}${lang === "dub" ? "?lang=dub" : ""}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-3 font-bold transition hover:bg-white/10"
                  >
                    ← Episodio {nav.prev}
                  </Link>
                )}
                {nav.next != null && (
                  <Link
                    href={`/ver/${anime.id}/${nav.next}${lang === "dub" ? "?lang=dub" : ""}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-bold text-black transition hover:-translate-y-0.5 hover:bg-[#ffd6e2]"
                  >
                    Episodio {nav.next} →
                  </Link>
                )}
                <Link
                  href={`/anime/${anime.id}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-3 font-bold transition hover:bg-white/10"
                >
                  Temporadas y episodios
                </Link>
                <MyListButton anime={toCard(anime)} />
              </nav>
            </div>
          </div>

          {aired.length > 1 && (
            <>
              <h2 className="mt-10 mb-3 text-lg font-extrabold">Episodios</h2>
              <ol className="flex flex-wrap gap-2">
                {aired.map((e) => {
                  const current = e.number === number;
                  return (
                    <li key={e.number}>
                      <Link
                        href={`/ver/${anime.id}/${e.number}${
                          lang === "dub" ? "?lang=dub" : ""
                        }`}
                        aria-current={current ? "page" : undefined}
                        aria-label={`Episodio ${e.number}`}
                        className={`grid h-10 min-w-12 place-items-center rounded-lg px-3 text-sm font-extrabold transition ${
                          current
                            ? "bg-white text-black"
                            : "bg-surface hover:bg-white/15"
                        }`}
                      >
                        {e.number}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

/** Blurred anime artwork filling the 16:9 player area, with centered content on top. */
function Backdrop({
  anime,
  children,
}: {
  anime: AnimeDetail;
  children: React.ReactNode;
}) {
  return (
    <div
      className="relative grid aspect-video w-full place-items-center overflow-hidden md:rounded-xl"
      style={{ backgroundColor: anime.coverImage.color ?? "#15151d" }}
    >
      <Image
        src={anime.bannerImage ?? anime.coverImage.extraLarge}
        alt=""
        fill
        sizes="100vw"
        quality={40}
        className="scale-110 object-cover blur-md brightness-[.35]"
      />
      <div className="relative animate-rise px-6 text-center">{children}</div>
    </div>
  );
}