import { CardGridSkeleton } from "@/components/Skeletons";

/** Loading state for /buscar: same structure as the loaded page (search field, heading, count, card grid). */
export function SearchResultsSkeleton() {
  return (
    <div role="status" aria-busy="true" className="px-[4vw] pt-28 pb-16">
      <span className="sr-only">Buscando…</span>
      <div aria-hidden="true" className="flex max-w-2xl animate-rise gap-3 max-sm:gap-2">
        <div className="skeleton h-13 flex-1 rounded-full" />
        <div className="skeleton h-13 w-28 rounded-full max-sm:w-24" />
      </div>
      <div aria-hidden="true" className="mt-8 animate-rise [animation-delay:60ms]">
        {/* Sized in em of the real <h1> font (AnimeGrid) so results land without a jump; phones wrap to 2 lines. */}
        <div className="skeleton h-[1.5em] w-full max-w-md rounded-md text-[clamp(28px,3.4vw,44px)] max-sm:h-[3em]" />
        <div className="skeleton mt-1 h-6 w-56 max-w-full rounded-md" />
      </div>
      <div className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-x-3 gap-y-24 pb-20 max-md:grid-cols-2 max-md:gap-y-6">
        <CardGridSkeleton count={12} delay={120} />
      </div>
    </div>
  );
}
