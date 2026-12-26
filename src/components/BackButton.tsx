"use client";

import { useRouter } from "next/navigation";

/** Goes back in history when there is a previous page in this tab; otherwise to `fallbackHref`. */
export function BackButton({ fallbackHref }: { fallbackHref: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallbackHref))}
      aria-label="Volver"
      className="glass-pill grid size-10 shrink-0 place-items-center rounded-full text-xl transition-[scale,background-color] duration-200 active:scale-90"
    >
      ←
    </button>
  );
}
