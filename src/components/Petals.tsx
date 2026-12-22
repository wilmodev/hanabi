import type { CSSProperties } from "react";

/** Deterministic pseudo-random so server and client render the same petals. */
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const PETALS = Array.from({ length: 18 }, (_, i) => ({
  left: `${rand(i) * 100}%`,
  animationDuration: `${9 + rand(i + 100) * 10}s`,
  animationDelay: `${-rand(i + 200) * 15}s`,
  scale: 0.6 + rand(i + 300) * 0.8,
  dx: `${rand(i + 400) * 240 - 120}px`,
}));

export function Petals() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-1 overflow-hidden motion-reduce:hidden">
      {PETALS.map((p, i) => (
        <span key={i} className="absolute -top-5" style={{ left: p.left, scale: p.scale }}>
          <span
            className="block h-2.5 w-3.5 animate-fall rounded-[14px_0_14px_0] bg-accent-soft opacity-75"
            style={{ animationDuration: p.animationDuration, animationDelay: p.animationDelay, "--dx": p.dx } as CSSProperties}
          />
        </span>
      ))}
    </div>
  );
}
