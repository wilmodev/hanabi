/** Pure helpers for the seasons & episodes page (no network; tested with node:test). */

export type SeasonLinks = { prequel: number | null; sequel: number | null };

/**
 * AniList models each season as its own media, linked by PREQUEL/SEQUEL relations.
 * Walk back to the first season, then forward, visiting each id once and at most `limit` ids.
 */
export async function buildSeasonChain(
  startId: number,
  getLinks: (id: number) => Promise<SeasonLinks>,
  limit = 12,
): Promise<number[]> {
  const seen = new Set<number>([startId]);
  let first = startId;
  for (let steps = 0; steps < limit; steps++) {
    const { prequel } = await getLinks(first);
    if (prequel == null || seen.has(prequel)) break;
    seen.add(prequel);
    first = prequel;
  }

  const chain: number[] = [first];
  const inChain = new Set(chain);
  let current = first;
  while (chain.length < limit) {
    const { sequel } = await getLinks(current);
    if (sequel == null || inChain.has(sequel)) break;
    chain.push(sequel);
    inChain.add(sequel);
    current = sequel;
  }
  return chain;
}

export function seasonLabel(index: number): string {
  return `Temporada ${index + 1}`;
}

export function parseEpisodeNumber(title: string): number | null {
  const m = /(?:episod[ei]o?|ep\.?)\s*(\d+)/i.exec(title);
  return m ? Number(m[1]) : null;
}

export type StreamingEpisode = { title: string; thumbnail: string | null; url: string; site: string };

export type EpisodeSource = {
  episodes: number | null;
  nextAiringEpisode: { episode: number; airingAt: number } | null;
  streamingEpisodes: StreamingEpisode[];
  airingSchedule: { episode: number; airingAt: number }[];
};

export type Episode = {
  number: number;
  thumbnail: string | null;
  url: string | null;
  site: string | null;
  /** Unix seconds when it airs; null when already released or unknown. */
  airingAt: number | null;
  aired: boolean;
};

/** Episode list for one season: released ones first, then the scheduled upcoming ones. */
export function buildEpisodes(src: EpisodeSource, nowMs: number): Episode[] {
  const byNumber = new Map<number, StreamingEpisode>();
  for (const s of src.streamingEpisodes) {
    const n = parseEpisodeNumber(s.title);
    if (n != null && !byNumber.has(n)) byNumber.set(n, s);
  }
  const schedule = new Map(src.airingSchedule.map((a) => [a.episode, a.airingAt]));
  if (src.nextAiringEpisode) schedule.set(src.nextAiringEpisode.episode, src.nextAiringEpisode.airingAt);

  const total = Math.max(src.episodes ?? 0, ...schedule.keys(), ...byNumber.keys(), 0);

  return Array.from({ length: total }, (_, i) => {
    const number = i + 1;
    const stream = byNumber.get(number);
    const at = schedule.get(number) ?? null;
    const aired = at == null || at * 1000 <= nowMs;
    return {
      number,
      thumbnail: stream?.thumbnail ?? null,
      url: stream?.url ?? null,
      site: stream?.site ?? null,
      airingAt: aired ? null : at,
      aired,
    };
  });
}
