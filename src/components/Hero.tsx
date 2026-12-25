"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type TouchEvent } from "react";
import type { Anime } from "@/lib/anilist";
import { displayTitle, formatLabel, translateGenre } from "@/lib/format";
import { useUiStore } from "@/store/useUiStore";
import { Petals } from "./Petals";

const SLIDE_MS = 7000;

export function Hero({ slides }: { slides: Anime[] }) {
  const [current, setCurrent] = useState(0);
  const openInfo = useUiStore((s) => s.openInfo);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setCurrent((c) => (c + 1) % slides.length), SLIDE_MS);
    return () => clearTimeout(t);
  }, [current, slides.length]);

  const touchX = useRef<number | null>(null);
  const anime = slides[current];
  if (!anime) return null;

  const go = (i: number) => setCurrent((i + slides.length) % slides.length);
  // Swipe between slides on touch screens.
  const onTouchStart = (e: TouchEvent) => (touchX.current = e.touches[0]?.clientX ?? null);
  const onTouchEnd = (e: TouchEvent) => {
    const start = touchX.current;
    const end = e.changedTouches[0]?.clientX;
    touchX.current = null;
    if (start == null || end == null || Math.abs(end - start) < 50) return;
    go(current + (end < start ? 1 : -1));
  };

  const title = displayTitle(anime.title);

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Destacados"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="relative overflow-hidden md:h-[min(72vh,600px)] md:min-h-[480px]"
    >
      {slides.map((s, i) => {
        // Only mount the current slide and its neighbours: enough for the crossfade, 3 images instead of 10.
        const n = slides.length;
        const near = i === current || i === (current + 1) % n || i === (current - 1 + n) % n;
        if (!near) return null;
        return (
        <div
          key={s.id}
          aria-hidden={i !== current}
          className={`absolute inset-0 transition-opacity duration-700 ease-cine ${i === current ? "opacity-100" : "opacity-0"}`}
          style={{ backgroundColor: s.coverImage.color ?? undefined }}
        >
          {/* A transition, not a keyframe animation: removing a keyframe snaps the outgoing slide back mid-fade. */}
          <div className={`absolute -inset-[4%] transition-transform duration-[9s] ease-out will-change-transform motion-reduce:transition-none ${i === current ? "translate-x-[-1%] translate-y-[1%] scale-108" : ""}`}>
            {/* AniList banners are low-res strips: use them as blurred ambience, not as the hero image. */}
            <Image src={s.bannerImage ?? s.coverImage.extraLarge} alt="" fill priority={i === 0} sizes="100vw" quality={40} className="scale-110 object-cover blur-md brightness-[.55] saturate-125" />
          </div>
        </div>
        );
      })}

      {/* Readability scrims: side scrim on wide screens, stronger bottom scrim on phones */}
      <div className="absolute inset-0 bg-linear-to-r from-bg via-bg/80 via-32% to-transparent to-65% max-md:hidden" />
      <div className="absolute inset-0 bg-linear-to-t from-bg via-bg/40 via-45% to-bg/30 md:via-transparent md:via-30% md:to-transparent" />

      <Petals />

      <div className="relative z-2 mx-[4vw] flex h-full items-center gap-10 pt-24 pb-14 max-md:flex-col max-md:gap-6 max-md:pt-20 max-md:pb-10 max-md:text-center md:justify-between md:pt-16">
        {/* Sharp 2:3 cover: on phones it leads the stack, on wide screens it sits on the right */}
        <div
          key={`poster-${anime.id}`}
          className="relative aspect-2/3 w-[clamp(150px,44vw,200px)] shrink-0 animate-poster-in-fast overflow-hidden rounded-xl shadow-[0_30px_60px_-12px_#000e,0_0_0_1px_#ffffff1a] md:order-2 md:mr-[4vw] md:w-[clamp(190px,17vw,260px)]"
          style={{ backgroundColor: anime.coverImage.color ?? "#15151d" }}
        >
          <Image src={anime.coverImage.extraLarge} alt={`Portada de ${title}`} fill sizes="(max-width: 768px) 44vw, 260px" priority={current === 0} className="object-cover" />
        </div>

        <div key={anime.id} aria-live="polite" className="max-w-[560px] *:animate-rise-fast max-md:flex max-md:flex-col max-md:items-center lg:max-w-[48vw]">
          <span className="inline-flex items-center gap-2 text-[13px] font-bold tracking-[0.12em] text-accent-soft uppercase max-md:text-[11px]">
            <b className="rounded bg-accent px-1.75 py-0.5 tracking-wide text-white">N.º {current + 1}</b> en tendencia hoy
          </span>
          <h1 className="mt-3.5 mb-3 line-clamp-3 text-[clamp(26px,5vw,64px)] leading-[1.05] font-black text-balance max-md:mt-2.5" style={{ animationDelay: "50ms" }}>
            {title}
          </h1>
          <Meta anime={anime} className="max-md:justify-center max-md:text-sm" style={{ animationDelay: "100ms" }} />
          <ul aria-label="Géneros" className="mb-6 flex flex-wrap gap-2 max-md:mb-5 max-md:justify-center" style={{ animationDelay: "150ms" }}>
            {anime.genres.slice(0, 4).map((g, i) => (
              <li key={g} className={`rounded-full border border-white/30 bg-black/30 px-3 py-1 text-sm text-[#e2e2ea] backdrop-blur-sm max-md:text-xs ${i > 2 ? "max-md:hidden" : ""}`}>
                {translateGenre(g)}
              </li>
            ))}
          </ul>
          <div className="flex gap-3 max-md:grid max-md:w-full max-md:max-w-sm max-md:grid-cols-2" style={{ animationDelay: "200ms" }}>
            <Link
              href={`/ver/${anime.id}`}
              className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-white px-6.5 py-3 text-[17px] font-bold text-black transition duration-200 ease-cine hover:-translate-y-0.5 hover:bg-[#ffd6e2] active:scale-97 max-md:px-3 max-md:text-[15px]"
            >
              ▶ Reproducir
            </Link>
            <button
              type="button"
              onClick={() => openInfo(anime)}
              className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#6d6d7a]/60 px-6.5 py-3 text-[17px] font-bold text-white transition duration-200 ease-cine hover:-translate-y-0.5 active:scale-97 max-md:px-3 max-md:text-[15px]"
            >
              ⓘ Más info
            </button>
          </div>

          <div role="group" aria-label="Elegir destacado" className="mt-7 flex flex-wrap gap-1.5 max-md:mt-6 max-md:justify-center" style={{ animationDelay: "250ms" }}>
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`${i + 1}. ${displayTitle(s.title)}`}
                aria-current={i === current}
                onClick={() => go(i)}
                className="grid h-6 w-6 place-items-center max-md:w-5"
              >
                <span className="relative h-1 w-full overflow-hidden rounded bg-white/25">
                  {i === current && <span key={current} className="absolute inset-0 origin-left animate-fill bg-accent" />}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Meta({ anime, className = "", style }: { anime: Anime; className?: string; style?: CSSProperties }) {
  return (
    <div className={`mb-3.5 flex flex-wrap gap-3 text-[15px] text-muted ${className}`} style={style}>
      {anime.averageScore != null && <span className="font-bold text-match">{anime.averageScore}% puntuación</span>}
      {anime.seasonYear && <span>{anime.seasonYear}</span>}
      <span>{formatLabel(anime.format, anime.episodes)}</span>
    </div>
  );
}
