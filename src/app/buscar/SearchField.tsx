/** Search form for /buscar. Server-rendered (plain GET form), styled like the header search: glass fill, accent focus glow. */
export function SearchField({ q }: { q: string }) {
  return (
    <form role="search" action="/buscar" className="flex max-w-2xl gap-3 max-sm:gap-2">
      <label htmlFor="page-search" className="sr-only">
        Buscar anime por título
      </label>
      <div className="group relative flex-1">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-4 z-10 -translate-y-1/2 text-muted transition-colors duration-200 group-focus-within:text-accent-soft"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-4-4" />
        </svg>
        <input
          id="page-search"
          name="q"
          type="search"
          enterKeyHint="search"
          defaultValue={q}
          placeholder="Títulos, por ej. Kimetsu no Yaiba"
          className="h-13 w-full rounded-xl border border-white/15 bg-white/8 pr-4 pl-12 text-base text-ink shadow-[inset_0_1px_0_#ffffff14] backdrop-blur-md transition-[border-color,background-color,box-shadow] duration-200 ease-cine placeholder:text-muted hover:border-white/30 focus:border-accent/80 focus:bg-white/10 focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-accent)_25%,transparent)] focus:outline-none"
        />
      </div>
      <button
        type="submit"
        className="h-13 rounded-xl bg-accent px-6 text-base font-bold text-white transition duration-200 ease-cine hover:brightness-110 active:scale-97"
      >
        Buscar
      </button>
    </form>
  );
}
