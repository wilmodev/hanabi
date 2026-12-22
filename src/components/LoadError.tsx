import Link from "next/link";

export function LoadError({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : "Error desconocido";
  return (
    <main id="contenido" className="grid min-h-[70vh] place-items-center p-8 pt-28 text-center">
      <div>
        <h1 className="mb-3 text-3xl font-black text-accent">No pudimos cargar el catálogo</h1>
        <p className="mb-6 text-muted">AniList no respondió ({message}). Tu lista guardada no se perdió.</p>
        <Link href="/" className="rounded-lg bg-white px-6 py-3 font-bold text-black">
          Reintentar
        </Link>
      </div>
    </main>
  );
}
