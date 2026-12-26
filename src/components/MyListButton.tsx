"use client";

import type { Anime } from "@/lib/anilist";
import { isInList, useUiStore } from "@/store/useUiStore";

export function MyListButton({ anime, className = "" }: { anime: Anime; className?: string }) {
  const inList = useUiStore((s) => isInList(s, anime.id));
  const toggleMyList = useUiStore((s) => s.toggleMyList);
  return (
    <button
      type="button"
      aria-pressed={inList}
      onClick={() => toggleMyList(anime)}
      className={`btn-glass [--g-dim:0.3] ${className}`}
    >
      {inList ? "✓ En Mi lista" : "＋ Mi lista"}
    </button>
  );
}
