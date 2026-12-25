"use client";

import { useRouteVisible } from "./useRouteVisible";

/** Trailer iframe that stops when you leave the page (see useRouteVisible). */
export function TrailerPlayer({ src, title }: { src: string; title: string }) {
  const visible = useRouteVisible();
  if (!visible) return null;

  return (
    <iframe
      key={src}
      src={src}
      title={title}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      className="absolute inset-0 size-full border-0"
    />
  );
}
