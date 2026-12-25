import type { CSSProperties, ReactNode } from "react";

/**
 * Loading placeholders that mirror each page's real layout (same sizes, so nothing jumps
 * when content arrives). Bones fade in with a small stagger and shimmer while waiting.
 */

function Bone({ className = "", delay = 0 }: { className?: string; delay?: number }) {
  // Two layers: both effects use the `animation` property, so entrance and shimmer can't share an element.
  return (
    <div aria-hidden="true" className={`animate-rise rounded-md ${className}`} style={{ animationDelay: `${delay}ms` } as CSSProperties}>
      <div className="skeleton size-full rounded-[inherit]" />
    </div>
  );
}

function Loading({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="relative overflow-hidden bg-linear-to-b from-[#1a1424] to-bg md:h-[min(72vh,600px)] md:min-h-[480px]">
      {/* faint accent glow so the empty hero still feels alive */}
      <div aria-hidden="true" className="absolute -top-1/3 right-[10%] size-[60vw] max-w-[700px] rounded-full bg-accent/10 blur-3xl" />
      <div className="relative mx-[4vw] flex h-full items-center gap-10 pt-24 pb-14 max-md:flex-col max-md:gap-6 max-md:pt-20 max-md:pb-10 md:justify-between md:pt-16">
        <Bone className="aspect-2/3 w-[clamp(150px,44vw,200px)] shrink-0 rounded-xl md:order-2 md:mr-[4vw] md:w-[clamp(190px,17vw,260px)]" />
        <div className="w-full max-w-[560px] space-y-4 max-md:flex max-md:flex-col max-md:items-center">
          <Bone className="h-4 w-48" delay={60} />
          <Bone className="h-12 w-full max-md:h-9" delay={120} />
          <Bone className="h-12 w-2/3 max-md:h-9" delay={160} />
          <Bone className="h-4 w-56" delay={220} />
          <div className="flex gap-2">
            {[0, 1, 2].map((i) => (
              <Bone key={i} className="h-7 w-20 rounded-full" delay={260 + i * 40} />
            ))}
          </div>
          <div className="flex gap-3 pt-2 max-md:grid max-md:w-full max-md:max-w-sm max-md:grid-cols-2">
            <Bone className="h-12 w-44 rounded-lg max-md:w-full" delay={360} />
            <Bone className="h-12 w-44 rounded-lg max-md:w-full" delay={400} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function RowSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <div className="mb-16 max-md:mb-10">
      <Bone className="mx-[4vw] h-6 w-60" delay={delay} />
      <div className="flex gap-2.5 overflow-hidden px-[4vw] pt-8">
        {Array.from({ length: 8 }, (_, i) => (
          <Bone key={i} className="aspect-video flex-[0_0_clamp(170px,15.5vw,260px)] rounded-lg" delay={delay + 60 + i * 40} />
        ))}
      </div>
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <Loading label="Cargando el inicio…">
      <HeroSkeleton />
      <div className="md:-mt-10">
        <RowSkeleton delay={100} />
        <RowSkeleton delay={200} />
        <RowSkeleton delay={300} />
      </div>
    </Loading>
  );
}

/** Card grid placeholders (catalog, search, Mi lista, "Cargar más"). */
export function CardGridSkeleton({ count = 12, delay = 0 }: { count?: number; delay?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} aria-hidden="true">
          <Bone className="aspect-video w-full rounded-lg" delay={delay + Math.min(i, 12) * 35} />
        </div>
      ))}
    </>
  );
}

type GridTheme = {
  label: string;
  title: string;
  message: string;
  /** Tint for the glow and the illustration (any CSS color). */
  tint: string;
  icon: ReactNode;
  cards?: number;
  withSearch?: boolean;
};

/** Grid page placeholder with a per-page identity: real title, tint, animated illustration and message. */
function GridPageSkeleton({ label, title, message, tint, icon, cards = 16, withSearch = false }: GridTheme) {
  return (
    <Loading label={label} className="relative overflow-hidden px-[4vw] pt-28 pb-16">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-[10%] size-[480px] rounded-full opacity-20 blur-3xl" style={{ backgroundColor: tint }} />
      <div className="relative flex items-center gap-4">
        <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-2xl border border-white/10 bg-surface" style={{ color: tint }}>
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          {withSearch ? (
            <Bone className="h-13 max-w-2xl rounded-lg" />
          ) : (
            <p aria-hidden="true" className="animate-rise text-[clamp(28px,3.4vw,44px)] leading-tight font-black">
              {title}
            </p>
          )}
          <p aria-hidden="true" className="mt-1 animate-rise text-sm font-semibold [animation-delay:80ms]" style={{ color: tint }}>
            {message}
          </p>
        </div>
      </div>
      <div className="relative mt-8 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-x-3 gap-y-6 max-md:grid-cols-2">
        <CardGridSkeleton count={cards} delay={120} />
      </div>
    </Loading>
  );
}

const svg = (children: ReactNode, className = "") => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {children}
  </svg>
);

export function SeriesSkeleton() {
  return (
    <GridPageSkeleton
      label="Cargando series…"
      title="Series"
      message="Sintonizando series…"
      tint="#7cc4ff"
      icon={svg(
        <>
          <rect x="3" y="5" width="18" height="12" rx="2" />
          <rect x="5.5" y="7.5" width="13" height="7" rx="1" fill="currentColor" stroke="none" className="animate-flicker" />
          <path d="M8 21h8M12 17v4" />
        </>,
      )}
    />
  );
}

export function MoviesSkeleton() {
  return (
    <GridPageSkeleton
      label="Cargando películas…"
      title="Películas"
      message="Preparando las palomitas…"
      tint="#ffc46e"
      icon={svg(
        <>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="7" r="1.6" />
          <circle cx="16.8" cy="10.5" r="1.6" />
          <circle cx="15" cy="16" r="1.6" />
          <circle cx="9" cy="16" r="1.6" />
          <circle cx="7.2" cy="10.5" r="1.6" />
        </>,
        "animate-spin [animation-duration:3s]",
      )}
    />
  );
}

export function OvasSkeleton() {
  return (
    <GridPageSkeleton
      label="Cargando OVAs…"
      title="OVAs"
      message="Desempolvando OVAs…"
      tint="#b9a6ff"
      icon={svg(
        <>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2.5" />
          <path d="M12 3a9 9 0 0 1 9 9" strokeOpacity=".5" />
        </>,
        "animate-spin [animation-duration:1.6s]",
      )}
    />
  );
}

export function MyListSkeleton() {
  return (
    <GridPageSkeleton
      label="Cargando tu lista…"
      title="Mi lista"
      message="Abriendo tu lista…"
      tint="#ff7eb6"
      cards={8}
      icon={svg(<path d="M6 3h12v18l-6-4-6 4z" fill="currentColor" fillOpacity=".25" />, "animate-float-soft")}
    />
  );
}

export function SearchSkeleton() {
  return (
    <GridPageSkeleton
      label="Buscando…"
      title="Buscar"
      message="Buscando en AniList…"
      tint="#5fd4c4"
      withSearch
      icon={svg(
        <g className="animate-orbit" style={{ transformOrigin: "12px 12px" }}>
          <circle cx="11" cy="11" r="6" />
          <path d="m20 20-4.5-4.5" />
        </g>,
      )}
    />
  );
}

function SeasonsNavBones() {
  return (
    <div className="mx-[4vw] flex gap-2 overflow-hidden border-b border-white/10 py-3">
      {[0, 1, 2, 3].map((i) => (
        <Bone key={i} className="h-13 w-32 shrink-0 rounded-lg" delay={300 + i * 50} />
      ))}
    </div>
  );
}

function EpisodesBones() {
  return (
    <div className="mx-[4vw] py-10">
      <Bone className="mb-6 h-7 w-64" delay={350} />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-4 gap-y-6 max-sm:grid-cols-1">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="space-y-2" aria-hidden="true">
            <Bone className="aspect-video w-full rounded-lg" delay={400 + i * 35} />
            <Bone className="h-4 w-28" delay={440 + i * 35} />
            <Bone className="h-3 w-40" delay={460 + i * 35} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Seasons nav placeholder (same height as the real sticky nav). */
export function SeasonsNavSkeleton() {
  return (
    <Loading label="Cargando temporadas…">
      <SeasonsNavBones />
    </Loading>
  );
}

/** Episodes section placeholder (heading + card grid, same layout as the real section). */
export function EpisodesSkeleton() {
  return (
    <Loading label="Cargando episodios…">
      <EpisodesBones />
    </Loading>
  );
}

/** "Películas, OVAs y especiales" row placeholder. */
export function RelatedSkeleton() {
  return (
    <Loading label="Cargando relacionados…" className="mx-[4vw] pb-12">
      <Bone className="mb-5 h-7 w-72" />
      <div className="no-scrollbar flex gap-4 overflow-hidden pb-2">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="w-[150px] shrink-0 space-y-2" aria-hidden="true">
            <Bone className="aspect-2/3 w-full rounded-lg" delay={i * 40} />
            <Bone className="h-4 w-28" delay={i * 40 + 40} />
          </div>
        ))}
      </div>
    </Loading>
  );
}

export function DetailSkeleton() {
  return (
    <Loading label="Cargando temporadas y episodios…">
      <div className="relative overflow-hidden bg-linear-to-b from-[#1a1424] to-bg">
        <div className="mx-[4vw] flex items-end gap-8 pt-28 pb-10 max-md:flex-col max-md:items-center max-md:gap-5 max-md:pt-22">
          <Bone className="aspect-2/3 w-[clamp(140px,40vw,230px)] shrink-0 rounded-xl" />
          <div className="w-full max-w-3xl space-y-3 max-md:flex max-md:flex-col max-md:items-center">
            <Bone className="h-4 w-40" delay={60} />
            <Bone className="h-11 w-4/5 max-md:h-8" delay={120} />
            <Bone className="h-4 w-64" delay={180} />
            <div className="flex gap-2">
              {[0, 1, 2, 3].map((i) => (
                <Bone key={i} className="h-7 w-20 rounded-full" delay={220 + i * 40} />
              ))}
            </div>
            <div className="flex gap-3 pt-2">
              <Bone className="h-12 w-36 rounded-lg" delay={380} />
              <Bone className="h-12 w-36 rounded-lg" delay={420} />
            </div>
          </div>
        </div>
      </div>
      <SeasonsNavBones />
      <EpisodesBones />
    </Loading>
  );
}

export function PlayerSkeleton({ label = "Cargando el tráiler…" }: { label?: string } = {}) {
  return (
    <Loading label={label} className="bg-black pt-17 max-lg:pt-14">
      <div className="mx-auto max-w-[min(1400px,calc((100vh-140px)*16/9))]">
        <div className="flex items-center gap-3 px-[4vw] py-3 md:px-4">
          <Bone className="size-10 rounded-full" />
          <Bone className="h-4 w-52" delay={60} />
        </div>
        <div className="relative grid aspect-video w-full place-items-center overflow-hidden md:rounded-xl">
          <Bone className="absolute inset-0" delay={100} />
          {/* play glyph pulsing in the middle of the empty player */}
          <span aria-hidden="true" className="relative grid size-16 animate-pulse place-items-center rounded-full bg-white/10 text-2xl text-white/70">
            ▶
          </span>
        </div>
      </div>
      <div className="bg-bg">
        <div className="mx-auto max-w-[1400px] space-y-3 px-[4vw] py-8 md:px-4">
          <Bone className="h-8 w-2/3" delay={200} />
          <Bone className="h-4 w-80" delay={240} />
          <Bone className="h-11 w-56 rounded-lg" delay={300} />
        </div>
      </div>
    </Loading>
  );
}
