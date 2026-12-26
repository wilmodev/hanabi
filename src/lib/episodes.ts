import type { Episode as EpisodeEntry } from "@/lib/seasons";

export function parseEpisodeParam(raw: string): number | null {
  if (!/^\d{1,5}$/.test(raw)) return null;
  const number = Number(raw);
  return Number.isInteger(number) && number > 0 ? number : null;
}

export function episodeNav(list: EpisodeEntry[], current: number) {
  const episode = list.find((e) => e.number === current);
  if (!episode) return null;

  const aired = list.filter((e) => e.aired).map((e) => e.number);
  const position = aired.indexOf(current);

  return {
    episode,
    prev: position > 0 ? aired[position - 1] : null,
    next: position >= 0 && position < aired.length - 1 ? aired[position + 1] : null,
  };
}

export function officialEpisodeUrl(episode: EpisodeEntry): string | null {
  return episode.url;
}