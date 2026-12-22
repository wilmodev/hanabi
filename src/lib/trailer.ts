export type Trailer = { id: string; site: string } | null;

// Video ids come from AniList and end up in an iframe src: accept only plain id characters.
const SAFE_ID = /^[\w-]{1,64}$/;

/** Embed URL for an AniList trailer, or null when there is none we can play safely. */
export function trailerEmbedUrl(trailer: Trailer): string | null {
  if (!trailer) return null;
  // AniList data sometimes carries stray whitespace (e.g. "LHtdKWJdif4\t").
  const id = trailer.id.trim();
  if (!SAFE_ID.test(id)) return null;
  switch (trailer.site.trim().toLowerCase()) {
    case "youtube":
      // youtube-nocookie: YouTube's privacy-enhanced mode (no cookies until the viewer interacts).
      return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
    case "dailymotion":
      return `https://www.dailymotion.com/embed/video/${id}?autoplay=1`;
    default:
      return null;
  }
}
