"use client";

import Image from "next/image";
import Link from "next/link";
import type { Anime } from "@/lib/anilist";
import { displayTitle, formatLabel, translateGenre } from "@/lib/format";
import { isInList, useUiStore } from "@/store/useUiStore";

const airingFmt = new Intl.DateTimeFormat("es-AR", {
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Argentina/Buenos_Aires",
});

type CardProps = { anime: Anime; layout?: "row" | "grid" };

export function AnimeCard({ anime, layout = "row" }: CardProps) {
  const title = displayTitle(anime.title);
  const openInfo = useUiStore((s) => s.openInfo);
  const inList = useUiStore((s) => isInList(s, anime.id));
  const isLiked = useUiStore((s) => s.liked.includes(anime.id));
  const toggleMyList = useUiStore((s) => s.toggleMyList);
  const toggleLiked = useUiStore((s) => s.toggleLiked);
  const next = anime.nextAiringEpisode;

  const icon =
    "grid size-7.5 place-items-center rounded-full border-2 border-white/50 text-[13px] transition duration-200 hover:scale-110 hover:border-white aria-pressed:border-accent aria-pressed:bg-accent";

  return (
    <article
      className={`group/card relative z-1 rounded-lg transition duration-350 ease-cine
        hover:z-10 hover:-translate-y-2.5 hover:scale-118 hover:shadow-[0_18px_40px_#000c] hover:delay-150
        focus-within:z-10 focus-within:-translate-y-2.5 focus-within:scale-118
        max-md:hover:transform-none max-md:focus-within:transform-none ${
          layout === "row" ? "flex-[0_0_clamp(170px,15.5vw,260px)] snap-start first:origin-left last:origin-right" : "w-full"
        }`}
    >
      <button
        type="button"
        onClick={() => openInfo(anime)}
        aria-label={`Más información de ${title}`}
        className="relative block aspect-video w-full overflow-hidden rounded-lg text-left"
        style={{ backgroundColor: anime.coverImage.color ?? "#15151d" }}
      >
        <Image
          src={anime.bannerImage ?? anime.coverImage.extraLarge}
          alt=""
          fill
          sizes="(max-width: 768px) 45vw, 18vw"
          className="object-cover transition-transform duration-600 ease-cine group-hover/card:scale-105"
        />
        <span className="absolute inset-0 bg-linear-to-t from-black/85 via-black/10 to-transparent" />
        {next && (
          <span className="absolute top-2 left-2 rounded-sm bg-accent px-1.5 py-0.5 text-[11px] font-extrabold">
            Ep. {next.episode} · {airingFmt.format(new Date(next.airingAt * 1000))}
          </span>
        )}
        <span className="absolute right-[30%] bottom-2.5 left-2.5 line-clamp-2 text-[15px] leading-tight font-black [text-shadow:0_2px_8px_#0008]">
          {title}
        </span>
      </button>

      {/* Hover/focus details panel (desktop only; touch opens the dialog instead). */}
      <div
        className="pointer-events-none absolute inset-x-0 top-full -mt-1.5 -translate-y-1.5 rounded-b-lg bg-surface p-3 opacity-0 transition duration-300 ease-cine
          group-focus-within/card:pointer-events-auto group-focus-within/card:translate-y-0 group-focus-within/card:opacity-100
          group-hover/card:pointer-events-auto group-hover/card:translate-y-0 group-hover/card:opacity-100 group-hover/card:delay-200
          max-md:hidden"
      >
        <div className="mb-2 flex gap-1.5">
          <Link href={`/ver/${anime.id}`} aria-label={`Reproducir el tráiler de ${title}`} className={`${icon} border-white bg-white text-black`}>
            ▶
          </Link>
          <button type="button" aria-pressed={inList} aria-label={`${inList ? "Quitar" : "Agregar"} ${title} ${inList ? "de" : "a"} Mi lista`} onClick={() => toggleMyList(anime)} className={icon}>
            {inList ? "✓" : "＋"}
          </button>
          <button type="button" aria-pressed={isLiked} aria-label={`Me gusta ${title}`} onClick={() => toggleLiked(anime.id)} className={icon}>
            ♥
          </button>
          <button type="button" aria-label={`Más información de ${title}`} onClick={() => openInfo(anime)} className={`${icon} ml-auto`}>
            ⌄
          </button>
        </div>
        <small className="block text-xs text-muted">
          {anime.averageScore != null && <b className="text-match">{anime.averageScore}% puntuación · </b>}
          {formatLabel(anime.format, anime.episodes)}
        </small>
        <small className="block text-xs text-muted">{anime.genres.slice(0, 3).map(translateGenre).join(" · ")}</small>
      </div>
    </article>
  );
}
