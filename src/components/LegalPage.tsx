import type { ReactNode } from "react";

export type LegalSection = { title: string; body: ReactNode };

/** Shared layout for Términos y Condiciones / Política de Privacidad. */
export function LegalPage({ title, intro, updated, sections }: { title: string; intro: ReactNode; updated: string; sections: LegalSection[] }) {
  return (
    <main id="contenido" className="mx-auto max-w-3xl px-[4vw] pt-28 pb-20 md:px-0">
      <p className="text-[13px] font-bold tracking-[0.12em] text-accent-soft uppercase">Legal</p>
      <h1 className="mt-2 text-[clamp(30px,4vw,46px)] leading-tight font-black">{title}</h1>
      <p className="mt-2 text-sm text-muted">Última actualización: {updated}</p>
      <p className="mt-6 text-[17px] leading-relaxed text-[#e2e2ea]">{intro}</p>

      <nav aria-label="En esta página" className="mt-8 rounded-xl border border-white/10 bg-surface p-5">
        <p className="mb-2 text-sm font-bold text-muted">En esta página</p>
        <ol className="grid gap-1.5 sm:grid-cols-2">
          {sections.map((s, i) => (
            <li key={s.title}>
              <a href={`#s${i + 1}`} className="text-sm text-ink transition-colors hover:text-accent-soft">
                {i + 1}. {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {sections.map((s, i) => (
        <section key={s.title} id={`s${i + 1}`} aria-labelledby={`s${i + 1}-t`} className="mt-10 scroll-mt-24">
          <h2 id={`s${i + 1}-t`} className="text-xl font-extrabold">
            <span className="mr-2 text-accent">{i + 1}.</span>
            {s.title}
          </h2>
          <div className="mt-3 space-y-3 leading-relaxed text-[#d6d6de]">{s.body}</div>
        </section>
      ))}
    </main>
  );
}
