"use client";

import Link from "next/link";
import { AnimeGrid } from "@/components/AnimeGrid";
import { MyListSkeleton } from "@/components/Skeletons";
import { useUiStore } from "@/store/useUiStore";

export function MyList() {
  const hydrated = useUiStore((s) => s.hydrated);
  const items = useUiStore((s) => s.myList);

  if (!hydrated) return <MyListSkeleton />;

  return (
    <AnimeGrid
      title="Mi lista"
      subtitle={items.length ? `${items.length} ${items.length === 1 ? "anime guardado" : "anime guardados"} en este navegador` : undefined}
      items={items}
      empty={
        <div className="max-w-md">
          <p className="mb-5 text-muted">
            Todavía no guardaste nada. Tocá <b className="text-ink">＋</b> en cualquier tarjeta o “＋ Mi lista” en la ficha de un anime.
          </p>
          <Link href="/" className="rounded-lg bg-white px-6 py-3 font-bold text-black">
            Explorar el inicio
          </Link>
        </div>
      }
    />
  );
}
