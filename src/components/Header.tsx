"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useUiStore } from "@/store/useUiStore";

const icon = (d: ReactNode) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

const NAV = [
  { href: "/", label: "Inicio", icon: icon(<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />) },
  { href: "/series", label: "Series", icon: icon(<><rect x="3" y="5" width="18" height="12" rx="2" /><path d="M8 21h8M12 17v4" /></>) },
  { href: "/peliculas", label: "Películas", icon: icon(<><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4" /></>) },
  { href: "/ovas", label: "OVAs", icon: icon(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.5" /></>) },
  { href: "/mi-lista", label: "Mi lista", icon: icon(<path d="M6 3h12v18l-6-4-6 4z" />) },
] as const;

const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [searching, setSearching] = useState(false);
  const myListCount = useUiStore((s) => s.myList.length);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      // Phones: hide the top bar while scrolling down, bring it back on scroll up.
      if (Math.abs(y - lastY) > 6) setHidden(y > lastY && y > 160);
      lastY = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Only the home page has a hero behind the header.
  const solid = scrolled || pathname !== "/";

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] transition duration-400 ease-cine ${
          solid ? "bg-bg/95 shadow-[0_1px_0_#ffffff12] backdrop-blur-md" : "bg-linear-to-b from-black/80 to-transparent"
        } ${hidden && !searching ? "max-lg:-translate-y-full" : ""}`}
      >
        <div className="relative flex h-17 items-center gap-8 px-[4vw] max-lg:h-14 max-lg:gap-3">
          <Link href="/" aria-label="Hanabi, inicio" className="flex shrink-0 items-center gap-2 text-[28px] font-black tracking-[0.08em] text-accent max-lg:text-[21px]">
            <HanabiMark />
            HANABI
          </Link>

          <nav aria-label="Principal" className="max-lg:hidden">
            <ul className="flex gap-6">
              {NAV.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={isActive(pathname, href) ? "page" : undefined}
                    className="relative py-1 text-[15px] text-muted transition-colors hover:text-ink aria-[current=page]:font-bold aria-[current=page]:text-ink
                      after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded after:bg-accent after:transition-transform after:duration-300 after:ease-cine
                      hover:after:scale-x-100 aria-[current=page]:after:scale-x-100"
                  >
                    {label}
                    {href === "/mi-lista" && myListCount > 0 && <Badge>{myListCount}</Badge>}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-4">
            <SearchBox open={searching} setOpen={setSearching} />
          </div>
        </div>
      </header>

      {/* Tab bar for phones/tablets. Outside <header>: its backdrop-filter would contain this fixed bar. */}
      <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <ul className="mx-auto grid max-w-xl grid-cols-5">
          {NAV.map(({ href, label, icon: navIcon }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={isActive(pathname, href) ? "page" : undefined}
                className="group relative flex h-15 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted transition-colors aria-[current=page]:text-ink"
              >
                <span className="relative grid h-7 w-12 place-items-center rounded-full transition duration-300 ease-cine group-active:scale-90 group-aria-[current=page]:bg-accent/20 group-aria-[current=page]:text-accent">
                  {navIcon}
                  {href === "/mi-lista" && myListCount > 0 && (
                    <span className="absolute -top-1 right-0.5 grid min-w-4.5 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">{myListCount}</span>
                  )}
                </span>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

function Badge({ children }: { children: ReactNode }) {
  return <span className="ml-1.5 rounded bg-accent px-1.5 text-xs font-bold text-white">{children}</span>;
}

const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;

function SearchBox({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);

  // "/" focuses the search on desktop, unless the user is typing somewhere or holds a modifier.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !isDesktop()) return;
      const t = e.target;
      if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const close = () => {
    setOpen(false);
    setQuery("");
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return input.current?.focus();
    router.push(`/buscar?q=${encodeURIComponent(q)}`);
    input.current?.blur();
    setOpen(false);
  };

  const iconClass = "absolute left-0 top-0 h-full w-9.5 place-items-center text-muted transition-colors duration-200 hover:text-ink group-focus-within:text-accent-soft";
  const glass = (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  );

  return (
    // On phones the open search covers the whole bar instead of squeezing next to the logo.
    <form
      role="search"
      onSubmit={submit}
      className={`flex items-center ${open ? "max-lg:absolute max-lg:inset-0 max-lg:z-10 max-lg:gap-3 max-lg:bg-bg max-lg:px-[4vw] max-lg:animate-rise" : ""}`}
    >
      <div className="group relative flex flex-1 items-center">
        <label htmlFor="header-search" className="sr-only">
          Buscar anime por título
        </label>
        <input
          ref={input}
          id="header-search"
          type="search"
          enterKeyHint="search"
          value={query}
          placeholder="Títulos, por ej. Frieren"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            close();
            e.currentTarget.blur();
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => !query && setOpen(false)}
          // Always open on desktop; on phones `open` expands it (invisible keeps it out of tab order and the a11y tree).
          // `visibility` stays out of the transition: mid-transition it is still hidden, so focus() would fail.
          // Other animated properties are listed explicitly (never transition-all) for the same reason.
          className={`h-9.5 w-64 rounded-lg border border-white/15 bg-white/8 pr-3 pl-10 text-sm text-ink shadow-[inset_0_1px_0_#ffffff14] backdrop-blur-md transition-[width,opacity,border-color,background-color,box-shadow] duration-300 ease-cine placeholder:text-muted hover:border-white/30 focus:border-accent/80 focus:bg-white/10 focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-accent)_25%,transparent)] focus:outline-none lg:w-72 lg:focus:w-80 peer ${
            open
              ? "max-lg:w-full max-lg:border-accent/80 max-lg:text-base"
              : "max-lg:pointer-events-none max-lg:invisible max-lg:w-9.5 max-lg:border-transparent max-lg:opacity-0"
          }`}
        />
        {/* Desktop: the input is always open, so this is a plain submit ("Buscar"). Empty submit just focuses the input. */}
        <button type="submit" aria-label="Buscar" className={`${iconClass} grid max-lg:hidden`}>
          {glass}
        </button>
        {/* Phones: opens the collapsed search, then submits once open. */}
        <button
          type={open ? "submit" : "button"}
          aria-label={open ? "Buscar" : "Abrir buscador"}
          onClick={(e) => {
            if (!open) {
              e.preventDefault();
              // Commit the open (visible) input first, then focus it inside the tap so iOS shows the keyboard.
              flushSync(() => setOpen(true));
              input.current?.focus();
            }
          }}
          className={`${iconClass} grid lg:hidden`}
        >
          {glass}
        </button>
        {!query && (
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 grid h-5 min-w-5 place-items-center rounded border border-white/20 bg-white/10 px-1 font-sans text-[11px] font-semibold text-muted transition-opacity duration-200 peer-focus:opacity-0 max-lg:hidden"
          >
            /
          </kbd>
        )}
      </div>
      {open && (
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={close} className="text-sm font-semibold text-muted lg:hidden">
          Cancelar
        </button>
      )}
    </form>
  );
}

export function HanabiMark({ size = 26, spin = true }: { size?: number; spin?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden="true" className={spin ? "animate-spin-slow" : undefined}>
      <g fill="currentColor">
        <circle cx="13" cy="5" r="3.4" />
        <circle cx="20.6" cy="10.5" r="3.4" />
        <circle cx="17.7" cy="19.5" r="3.4" />
        <circle cx="8.3" cy="19.5" r="3.4" />
        <circle cx="5.4" cy="10.5" r="3.4" />
        <circle cx="13" cy="13" r="2.6" className="fill-accent-soft" />
      </g>
    </svg>
  );
}
