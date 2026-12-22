"use client";

import Image from "next/image";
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

type Props = { episode: Episode; fallbackThumb: string; animeTitle: string };

export function EpisodeCard({ episode: e, fallbackThumb, animeTitle }: Props) {
  // Old streaming thumbnails can disappear: fall back to the anime artwork.
  const [broken, setBroken] = useState(false);
  const thumb = !broken && e.thumbnail ? e.thumbnail : fallbackThumb;
  const label = `Episodio ${e.number}`;

  const body = (
    <>
      <div className="relative aspect-video overflow-hidden rounded-lg bg-surface">
        <Image
          src={thumb}
          alt=""
          fill
          sizes="(max-width: 640px) 92vw, 300px"
          onError={() => setBroken(true)}
          className={`object-cover transition duration-500 ease-cine group-hover:scale-105 ${e.aired ? "" : "blur-sm brightness-50 grayscale"} ${thumb === fallbackThumb && e.aired ? "brightness-75" : ""}`}
        />
        <span className="absolute top-2 left-2 rounded bg-black/75 px-2 py-0.5 text-xs font-extrabold">EP {e.number}</span>
        {e.aired && e.url && (
          <span className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
            <span className="grid size-12 place-items-center rounded-full bg-white/90 text-lg text-black shadow-lg">▶</span>
          </span>
        )}
        {!e.aired && (
          <span className="absolute inset-0 grid place-items-center text-sm font-bold">
            <span className="rounded-full bg-black/70 px-3 py-1">Próximamente</span>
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

  if (e.aired && e.url) {
    return (
      <a href={e.url} target="_blank" rel="noopener noreferrer" aria-label={`Ver ${label} de ${animeTitle} en ${e.site ?? "streaming"} (se abre en otra pestaña)`} className="group block rounded-lg">
        {body}
      </a>
    );
  }
  return <div className={`group ${e.aired ? "" : "opacity-80"}`}>{body}</div>;
}
