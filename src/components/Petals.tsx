import type { CSSProperties } from "react";

/**
 * Deterministic pseudo-random in [0, 1) so server and client render the same petals.
 * Integer-only (mulberry32 step): Math.sin's last digits differ between JS engines, which
 * made Node's SSR styles mismatch the browser's and broke hydration.
 */
function rand(seed: number) {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const fixed = (n: number) => n.toFixed(2);

const PETALS = Array.from({ length: 18 }, (_, i) => ({
  left: `${fixed(rand(i) * 100)}%`,
  animationDuration: `${fixed(9 + rand(i + 100) * 10)}s`,
  animationDelay: `${fixed(-rand(i + 200) * 15)}s`,
  scale: Number(fixed(0.6 + rand(i + 300) * 0.8)),
  dx: `${fixed(rand(i + 400) * 240 - 120)}px`,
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
