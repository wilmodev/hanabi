export type Season = "WINTER" | "SPRING" | "SUMMER" | "FALL";

export function currentSeason(date: Date): { season: Season; year: number } {
  const m = date.getMonth();
  const season: Season = m < 3 ? "WINTER" : m < 6 ? "SPRING" : m < 9 ? "SUMMER" : "FALL";
  return { season, year: date.getFullYear() };
}

/** Romaji is how Spanish-speaking fans know most titles ("Kimetsu no Yaiba"). */
export function displayTitle(title: { english: string | null; romaji: string }): string {
  return title.romaji || title.english || "Sin título";
}

const FORMATS: Record<string, string> = {
  TV: "Serie",
  TV_SHORT: "Corto",
  MOVIE: "Película",
  SPECIAL: "Especial",
  OVA: "OVA",
  ONA: "ONA",
  MUSIC: "Video musical",
};

export function formatLabel(format: string | null, episodes: number | null): string {
  const label = (format && FORMATS[format]) ?? format ?? "Anime";
  if (format === "MOVIE" || !episodes) return label;
  return `${label} · ${episodes} ${episodes === 1 ? "episodio" : "episodios"}`;
}

const GENRES: Record<string, string> = {
  Action: "Acción",
  Adventure: "Aventura",
  Comedy: "Comedia",
  Drama: "Drama",
  Ecchi: "Ecchi",
  Fantasy: "Fantasía",
  Horror: "Terror",
  "Mahou Shoujo": "Mahou shoujo",
  Mecha: "Mecha",
  Music: "Música",
  Mystery: "Misterio",
  Psychological: "Psicológico",
  Romance: "Romance",
  "Sci-Fi": "Ciencia ficción",
  "Slice of Life": "Recuentos de la vida",
  Sports: "Deportes",
  Supernatural: "Sobrenatural",
  Thriller: "Suspenso",
};

export function translateGenre(genre: string): string {
  return GENRES[genre] ?? genre;
}

const STATUSES: Record<string, string> = {
  RELEASING: "En emisión",
  FINISHED: "Finalizado",
  NOT_YET_RELEASED: "Próximamente",
  CANCELLED: "Cancelado",
  HIATUS: "En pausa",
};

export function statusLabel(status: string): string {
  return STATUSES[status] ?? status;
}

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', "#039": "'", apos: "'", lt: "<", gt: ">", nbsp: " " };

/**
 * AniList synopsis (English only) as plain paragraphs: drops spoilers (~!…!~), HTML tags and
 * the trailing "(Source: …)" credit, and decodes the common HTML entities.
 */
export function cleanDescription(description: string | null): string[] {
  if (!description) return [];
  return description
    .replace(/~![\s\S]*?!~/g, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|quot|#039|apos|lt|gt|nbsp);/g, (_, e: string) => ENTITIES[e])
    .split(/\n+/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p && !/^\(Source:.*\)$/i.test(p));
}
