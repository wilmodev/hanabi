"use client";

import { useId, useState } from "react";

/**
 * Synopsis that collapses to ~3 lines on phones (md and up always show it in full).
 * The initial state is the same on server and client, so there is no hydration mismatch.
 */
export function Synopsis({ paragraphs }: { paragraphs: string[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (paragraphs.length === 0) return null;
  const long = paragraphs.length > 1 || paragraphs[0].length > 160;

  return (
    <div className="max-md:order-2">
      <div
        id={id}
        lang="en"
        className={`max-w-3xl text-[15px] leading-relaxed text-[#d6d6de] ${
          open ? "" : "max-md:line-clamp-3"
        }`}
      >
        {paragraphs.map((p, i) => (
          <p key={i} className="mt-3 max-md:first:mt-0 max-md:not-first:mt-2">
            {p}
          </p>
        ))}
      </div>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
          className="mt-1 inline-flex min-h-11 items-center text-sm font-bold text-ink underline underline-offset-4 md:hidden"
        >
          {open ? "Ver menos" : "Ver más"}
        </button>
      )}
    </div>
  );
}
