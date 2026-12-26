"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Episode } from "@/lib/seasons";

const airingFmt = new Intl.DateTimeFormat("es-AR", {
  weekday: "long",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Argentina/Buenos_Aires",
});

type Props = { animeId: number; episode: Episode; fallbackThumb: string; animeTitle: string };

export function EpisodeCard({ animeId, episode: e, fallbackThumb, animeTitle }: Props) {
  // Old streaming thumbnails can disappear: fall back to the anime artwork.
  const [broken, setBroken] = useState(false);
  const thumb = !broken && e.thumbnail ? e.thumbnail : fallbackThumb;
  const label = `Episodio ${e.number}`;

  const body = (
    <>
      <div className="relative aspect-video overflow-hidden rounded-xl bg-surface shadow-[0_0_0_1px_#ffffff14]">
        <Image
          src={thumb}
          alt=""
          fill
          sizes="(max-width: 640px) 92vw, 300px"
          onError={() => setBroken(true)}
          className={`object-cover transition duration-500 ease-cine group-hover:scale-105 ${e.aired ? "" : "blur-sm brightness-50 grayscale"} ${thumb === fallbackThumb && e.aired ? "brightness-75" : ""}`}
        />
        <span className="glass-flat absolute top-2 left-2 rounded-full px-2.5 py-0.5 text-xs font-extrabold">EP {e.number}</span>
        {e.aired && (
          <span className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
            <span className="grid size-12 place-items-center rounded-full bg-white/90 text-lg text-black shadow-[inset_0_1px_0_#fff,0_8px_24px_-6px_#000a]">▶</span>
          </span>
        )}
        {!e.aired && (
          <span className="absolute inset-0 grid place-items-center text-sm font-bold">
            <span className="glass-flat rounded-full px-3 py-1">Próximamente</span>
          </span>
        )}
      </div>
      <p className="mt-2 font-bold">{label}</p>
      <p className="text-sm text-muted">
        {e.aired
          ? e.url
            ? `Disponible en ${e.site ?? "streaming"}`
            : "Emitido"
          : e.airingAt
            ? `Se estrena el ${airingFmt.format(new Date(e.airingAt * 1000))}`
            : "Fecha a confirmar"}
      </p>
    </>
  );

  if (e.aired) {
    return (
      <Link href={`/ver/${animeId}/${e.number}`} aria-label={`Reproducir ${label} de ${animeTitle}`} className="group block rounded-xl">
        {body}
      </Link>
    );
  }
  return <div className={`group ${e.aired ? "" : "opacity-80"}`}>{body}</div>;
}
