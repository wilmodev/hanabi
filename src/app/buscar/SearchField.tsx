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
          className="glass h-13 w-full rounded-full pr-4 pl-12 text-base text-ink transition-[background-color,box-shadow] duration-200 ease-cine placeholder:text-muted focus:[--g-ring:0_0_0_1.5px_var(--color-accent),0_0_0_5px_color-mix(in_oklab,var(--color-accent)_28%,transparent)] focus:outline-none"
        />
      </div>
      <button
        type="submit"
        className="btn-accent h-13 text-base"
      >
        Buscar
      </button>
    </form>
  );
}
