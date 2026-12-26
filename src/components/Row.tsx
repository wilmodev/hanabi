"use client";

import { useRef, type ReactNode } from "react";

type Props = { id: string; title: string; children: ReactNode };

export function Row({ id, title, children }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  const arrow =
    "absolute inset-y-0 z-6 w-[4vw] text-3xl opacity-0 transition-opacity group-hover/row:opacity-100 focus-visible:opacity-100 max-md:hidden";

  return (
    <section aria-labelledby={id} className="group/row relative mb-16 hover:z-20 focus-within:z-20 max-md:mb-10">
      <h2 id={id} className="mx-[4vw] text-[22px] font-extrabold tracking-tight">
        {title}
      </h2>
      <div className="relative">
        <button type="button" aria-label={`Anteriores de ${title}`} onClick={() => scroll(-1)} className={`${arrow} left-0 bg-linear-to-r from-bg/90 to-transparent`}>
          ‹
        </button>
        {/* overflow-x clips vertically too. pt-8 (32px) fits a hovered card growing upward
            (~21px: scale 1.18 on a ~125px-tall card + 10px lift) without reaching the h2;
            pb-32 (offset by -mb-28) leaves room for the details panel below. */}
        <div ref={track} className="no-scrollbar -mb-28 flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-[4vw] px-[4vw] pt-8 pb-32">
          {children}
        </div>
        <button type="button" aria-label={`Siguientes de ${title}`} onClick={() => scroll(1)} className={`${arrow} right-0 bg-linear-to-l from-bg/90 to-transparent`}>
          ›
        </button>
      </div>
    </section>
  );
}
