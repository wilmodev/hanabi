"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Candidate } from "@/lib/megaplay";
import { useRouteVisible } from "./useRouteVisible";

const ORIGIN = "https://megaplay.buzz";
// A source that sends no message at all in this time counts as dead. Some servers take over 12s to boot.
const WATCHDOG_MS = 20_000;

export function EpisodeEmbed({
  candidates,
  title,
  nextHref,
  nextLabel,
  officialHref,
  officialSite,
}: {
  candidates: Candidate[];
  title: string;
  nextHref?: string;
  nextLabel?: string;
  officialHref?: string;
  officialSite?: string;
}) {
  const visible = useRouteVisible();
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const [exhausted, setExhausted] = useState(candidates.length === 0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const current = candidates[index];

  const next = useCallback(() => {
    setIndex((i) => {
      if (i + 1 >= candidates.length) {
        setExhausted(true);
        return i;
      }
      return i + 1;
    });
  }, [candidates.length]);

  useEffect(() => {
    if (!current) return;

    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(next, WATCHDOG_MS);

    function onMessage(event: MessageEvent) {
      if (event.origin !== ORIGIN) return;
      let data = event.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== "object") return;

      // Any player message (PLAYER_READY, PIP_STATE, time...) proves the source loaded. Waiting for
      // "time" alone killed working sources whenever playback had not started (e.g. iOS blocks autoplay).
      if (timer.current) clearTimeout(timer.current);
      if (data.event === "complete") setFinished(true);
      if (data.event === "error") next();
    }

    window.addEventListener("message", onMessage);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      window.removeEventListener("message", onMessage);
      // Hidden or switched source: the player restarts, so the "next" button must go too.
      setFinished(false);
    };
  }, [current, next]);

  if (exhausted) {
    return (
      <div className="absolute inset-0 grid place-items-center bg-black px-6 text-center">
        <div>
          <p className="text-lg font-extrabold">Ningún servidor tiene este episodio</p>
          <p className="mt-1 text-sm text-muted">Prueba el otro idioma o vuelve más tarde.</p>
          {officialHref && (
            <a
              href={officialHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-glass mt-4"
            >
              Ver en {officialSite}
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {visible && current && (
        // Keyed by URL: switching servers mounts a fresh iframe instead of navigating it,
        // which would add a history entry (see useRouteVisible).
        <iframe
          key={current.url}
          src={current.url}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="origin"
          className="absolute inset-0 size-full border-0"
        />
      )}
      {index > 0 && (
        <span className="glass-flat absolute top-2 left-2 rounded-full px-3 py-0.5 text-xs font-bold">
          Servidor {index + 1}
        </span>
      )}
      {finished && nextHref && (
        <Link
          href={nextHref}
          autoFocus
          className="btn-primary absolute right-4 bottom-16 animate-rise shadow-[0_10px_30px_-6px_#000c] max-md:right-2 max-md:bottom-12 max-md:px-4 max-md:py-2 max-md:text-sm"
        >
          Siguiente: {nextLabel ?? "episodio"} →
        </Link>
      )}
    </>
  );
}