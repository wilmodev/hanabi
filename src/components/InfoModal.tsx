"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { loadDescription } from "@/app/actions";
import { displayTitle, translateGenre } from "@/lib/format";
import { isInList, useUiStore } from "@/store/useUiStore";
import { Meta } from "./Hero";

export function InfoModal() {
  const ref = useRef<HTMLDialogElement>(null);
  const anime = useUiStore((s) => s.selected);
  const closeInfo = useUiStore((s) => s.closeInfo);
  const inList = useUiStore((s) => (anime ? isInList(s, anime.id) : false));
  const toggleMyList = useUiStore((s) => s.toggleMyList);

  // The store owns "open"; the native <dialog> gives focus trap, Esc and backdrop.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (anime && !d.open) d.showModal();
    if (!anime && d.open) d.close();
  }, [anime]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="info-title"
      onClose={closeInfo}
      onClick={(e) => e.target === e.currentTarget && closeInfo()}
      className="m-auto w-[min(760px,92vw)] overflow-hidden rounded-xl bg-surface p-0 text-ink backdrop:bg-black/70 backdrop:backdrop-blur-xs open:animate-pop"
    >
      {anime && (
        <>
          <button type="button" aria-label="Cerrar" onClick={closeInfo} className="absolute top-3.5 right-3.5 z-3 size-9.5 rounded-full bg-black/65 text-xl">
            ✕
          </button>
          <div className="relative h-[300px]" style={{ backgroundColor: anime.coverImage.color ?? undefined }}>
            <Image src={anime.bannerImage ?? anime.coverImage.extraLarge} alt="" fill sizes="760px" className="object-cover" />
            <div className="absolute inset-0 bg-linear-to-t from-surface to-transparent to-60%" />
          </div>
          <div className="relative z-2 -mt-15 px-8 pb-8">
            <h2 id="info-title" className="mb-2.5 text-[34px] leading-tight font-bold">
              {displayTitle(anime.title)}
            </h2>
            <Meta anime={anime} />
            <Synopsis key={anime.id} id={anime.id} />
            <div className="flex flex-wrap gap-3">
              <Link
                href={`/ver/${anime.id}`}
                onClick={closeInfo}
                className="inline-flex items-center gap-2.5 rounded-lg bg-white px-6.5 py-3 font-bold text-black transition hover:bg-[#ffd6e2]"
              >
                ▶ Reproducir
              </Link>
              <Link
                href={`/anime/${anime.id}`}
                onClick={closeInfo}
                className="inline-flex items-center gap-2.5 rounded-lg bg-[#6d6d7a]/60 px-6.5 py-3 font-bold transition hover:-translate-y-0.5"
              >
                Episodios
              </Link>
              <button
                type="button"
                aria-pressed={inList}
                onClick={() => toggleMyList(anime)}
                className="inline-flex items-center gap-2.5 rounded-lg bg-[#6d6d7a]/60 px-6.5 py-3 font-bold"
              >
                {inList ? "✓ En Mi lista" : "＋ Mi lista"}
              </button>
            </div>
            <small className="mt-5 block text-muted">Géneros: {anime.genres.map(translateGenre).join(", ")}</small>
          </div>
        </>
      )}
    </dialog>
  );
}

/** First synopsis paragraph, fetched when the modal opens (cards do not carry it). */
function Synopsis({ id }: { id: number }) {
  const [text, setText] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    loadDescription(id)
      .then((p) => alive && setText(p[0] ?? null))
      .catch(() => alive && setText(null));
    return () => {
      alive = false;
    };
  }, [id]);

  if (text === undefined) return <div aria-hidden="true" className="skeleton mb-5 h-16 rounded-md" />;
  if (!text) return null;
  return (
    <p lang="en" className="mb-5 line-clamp-4 text-[15px] leading-relaxed text-[#d6d6de]">
      {text}
    </p>
  );
}
