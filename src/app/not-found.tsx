import Link from "next/link";

export default function NotFound() {
  return (
    <main id="contenido" className="grid min-h-[70vh] place-items-center p-8 pt-28 text-center">
      <div>
        <p className="text-7xl font-black text-accent">404</p>
        <h1 className="mt-3 mb-3 text-3xl font-black">No encontramos ese anime</h1>
        <p className="mb-6 text-muted">Puede que el enlace esté mal o que AniList no tenga esa página.</p>
        <div className="flex justify-center gap-3">
          <Link href="/" className="rounded-lg bg-white px-6 py-3 font-bold text-black">
            Ir al inicio
          </Link>
          <Link href="/buscar" className="rounded-lg bg-surface px-6 py-3 font-bold">
            Buscar un anime
          </Link>
        </div>
      </div>
    </main>
  );
}
