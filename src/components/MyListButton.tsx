"use client";

import type { Anime } from "@/lib/anilist";
import { isInList, useUiStore } from "@/store/useUiStore";

export function MyListButton({ anime }: { anime: Anime }) {
  const inList = useUiStore((s) => isInList(s, anime.id));
  const toggleMyList = useUiStore((s) => s.toggleMyList);
  return (
    <button
      type="button"
      aria-pressed={inList}
      onClick={() => toggleMyList(anime)}
      className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-bold text-black transition hover:-translate-y-0.5 hover:bg-[#ffd6e2] active:scale-97"
    >
      {inList ? "✓ En Mi lista" : "＋ Mi lista"}
    </button>
  );
}
