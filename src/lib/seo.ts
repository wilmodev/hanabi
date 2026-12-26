/**
 * Pure SEO helpers: site URL, description truncation, keywords and social-card fields.
 * No Next imports on purpose, so node:test can load this file directly.
 */

const DEFAULT_SITE_URL = "http://localhost:3000";

export const SITE_NAME = "Hanabi";
export const SITE_LOCALE = "es_ES";

type Env = Record<string, string | undefined>;

function withScheme(raw: string): string {
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

/**
 * Absolute origin of the site, without a trailing slash. Precedence:
 * NEXT_PUBLIC_SITE_URL (custom domain), then https://${VERCEL_PROJECT_PRODUCTION_URL} (set by Vercel at
 * build and run time), then http://localhost:3000.
 */
export function siteUrl(env: Env = process.env): string {
  const explicit = env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const raw = explicit ? withScheme(explicit) : vercel ? withScheme(vercel) : DEFAULT_SITE_URL;
  return raw.replace(/\/+$/, "");
}

/** Max length Google shows for a meta description before cutting it itself. */
export const DESCRIPTION_MAX = 160;

/**
 * Collapses whitespace and, when the text exceeds `max`, cuts it at a word boundary and appends "…".
 * The result never exceeds `max` characters (the ellipsis included).
 */
export function truncateDescription(text: string, max: number = DESCRIPTION_MAX): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  let head = clean.slice(0, max - 1);
  // Mid-word cut: back up to the previous space, unless that would leave nothing.
  if (clean[max - 1] !== " ") {
    const space = head.lastIndexOf(" ");
    if (space > 0) head = head.slice(0, space);
  }
  return `${head.replace(/[\s,;:.\-–—]+$/, "")}…`;
}

/** The truncated text, or `fallback` when it is empty or whitespace only. */
export function descriptionOrFallback(text: string, fallback: string, max: number = DESCRIPTION_MAX): string {
  const out = truncateDescription(text, max);
  return out === "" ? fallback : out;
}

/** Description used when an anime has no synopsis. `format` is the short Spanish label ("Serie"). */
export function fallbackDescription(title: string, year: number | null, format: string): string {
  const detail = year ? `${year}, ${format}` : format;
  return `Mira todos los episodios de ${title} (${detail}) en ${SITE_NAME}.`;
}

/** Keyword list without blanks or case-insensitive duplicates (first spelling wins). */
export function buildKeywords(parts: (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    const value = part?.trim();
    if (!value || seen.has(value.toLowerCase())) continue;
    seen.add(value.toLowerCase());
    out.push(value);
  }
  return out;
}

type OgType = "website" | "video.tv_show" | "video.episode";
type SocialImage = { url: string; alt: string };

/**
 * Open Graph + Twitter Card fields. Next replaces nested `openGraph`/`twitter` objects wholesale
 * between segments, so every page that sets its own repeats siteName, locale and card type.
 * `title` is the full document title (Open Graph does not apply the title template).
 */
export function socialMeta<T extends OgType>(input: {
  type: T;
  title: string;
  description: string;
  /** Path (or absolute URL) of the page; resolved against metadataBase. */
  path: string;
  image?: SocialImage;
}) {
  const images = input.image ? { images: [{ url: input.image.url, alt: input.image.alt }] } : {};
  return {
    openGraph: {
      type: input.type,
      siteName: SITE_NAME,
      locale: SITE_LOCALE,
      title: input.title,
      description: input.description,
      url: input.path,
      ...images,
    },
    twitter: {
      card: "summary_large_image" as const,
      title: input.title,
      description: input.description,
      ...images,
    },
  };
}
