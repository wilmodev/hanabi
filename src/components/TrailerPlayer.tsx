"use client";

import { useEffect, useRef } from "react";

/**
 * Trailer iframe that stops when you leave the page.
 *
 * With cacheComponents, Next.js keeps recently visited routes mounted inside a hidden
 * <Activity> instead of unmounting them, so a plain <iframe> keeps playing audio after
 * navigation. Effects *are* cleaned up when a route is hidden, so the src lives here:
 * cleanup blanks the iframe (stopping playback) and the effect restores it on return.
 */
export function TrailerPlayer({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const iframe = ref.current;
    if (!iframe) return;
    iframe.src = src;
    return () => {
      iframe.src = "about:blank";
    };
  }, [src]);

  return (
    <iframe
      ref={ref}
      title={title}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      className="absolute inset-0 size-full border-0"
    />
  );
}
