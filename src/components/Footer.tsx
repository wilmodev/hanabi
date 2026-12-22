import Link from "next/link";
import { HanabiMark } from "./Header";

const COLUMNS = [
  {
    title: "Explorar",
    links: [
      { href: "/", label: "Inicio" },
      { href: "/series", label: "Series" },
      { href: "/peliculas", label: "Películas" },
      { href: "/ovas", label: "OVAs" },
    ],
  },
  {
    title: "Tu espacio",
    links: [
      { href: "/mi-lista", label: "Mi lista" },
      { href: "/buscar", label: "Buscar" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terminos-y-condiciones", label: "Términos y condiciones" },
      { href: "/politica-de-privacidad", label: "Política de privacidad" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative mt-10 overflow-hidden border-t border-white/10 bg-linear-to-b from-bg to-[#120d18]">
      {/* soft firework glow */}
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 left-1/2 size-[520px] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" />

      <div className="relative mx-[4vw] grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Link href="/" aria-label="Hanabi, inicio" className="inline-flex items-center gap-2 text-2xl font-black tracking-[0.08em] text-accent">
            <HanabiMark size={24} />
            HANABI
          </Link>
          <p className="mt-2 font-semibold text-accent-soft">De fans, para fans</p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            Hanabi no aloja video. Datos e imágenes de{" "}
            <a className="underline hover:text-ink" href="https://anilist.co">
              AniList
            </a>
            ; los episodios enlazan a plataformas externas.
          </p>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="mb-3 text-sm font-bold tracking-wide text-ink uppercase">{col.title}</h2>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-muted transition-colors hover:text-accent-soft">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="relative mx-[4vw] flex flex-wrap items-center justify-between gap-4 border-t border-white/10 py-6 text-xs text-muted">
        <p>© Hanabi · Hecho con 🎆 para la comunidad anime.</p>
        <a href="#" className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 transition hover:-translate-y-0.5 hover:border-white/40 hover:text-ink">
          ↑ Volver arriba
        </a>
      </div>
    </footer>
  );
}
