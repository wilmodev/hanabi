import { test } from "node:test";
import assert from "node:assert/strict";
import { buildEpisodes, fillThumbnails, buildSeasonChain, episodePageTitle, parseEpisodeNumber, seasonLabel, seasonPageTitle } from "./seasons.ts";

type Links = { prequel: number | null; sequel: number | null };
const fakeGraph = (g: Record<number, Links>) => async (id: number) => g[id] ?? { prequel: null, sequel: null };

test("buildSeasonChain walks back to the first season and forward to the last", async () => {
  const graph = { 1: { prequel: null, sequel: 2 }, 2: { prequel: 1, sequel: 3 }, 3: { prequel: 2, sequel: null } };
  assert.deepEqual(await buildSeasonChain(2, fakeGraph(graph)), [1, 2, 3]);
  assert.deepEqual(await buildSeasonChain(3, fakeGraph(graph)), [1, 2, 3]);
  assert.deepEqual(await buildSeasonChain(9, fakeGraph({})), [9]);
});

test("buildSeasonChain survives cycles and respects the step limit", async () => {
  const cyclic = { 1: { prequel: 2, sequel: 2 }, 2: { prequel: 1, sequel: 1 } };
  assert.deepEqual(await buildSeasonChain(1, fakeGraph(cyclic)), [2, 1]);
  const long = Object.fromEntries(
    Array.from({ length: 40 }, (_, i) => [i + 1, { prequel: i || null, sequel: i + 2 }]),
  ) as Record<number, Links>;
  assert.equal((await buildSeasonChain(1, fakeGraph(long), 5)).length, 5);
});

test("parseEpisodeNumber reads AniList streaming titles", () => {
  assert.equal(parseEpisodeNumber("Episode 12 - The Journey's End"), 12);
  assert.equal(parseEpisodeNumber("Episodio 3 - Algo"), 3);
  assert.equal(parseEpisodeNumber("Ep. 7"), 7);
  assert.equal(parseEpisodeNumber("Special"), null);
});

test("buildEpisodes lists finished seasons with thumbnails matched by number", () => {
  const eps = buildEpisodes(
    {
      episodes: 3,
      nextAiringEpisode: null,
      streamingEpisodes: [
        { title: "Episode 2 - B", thumbnail: "t2.jpg", url: "u2", site: "Crunchyroll" },
        { title: "Episode 1 - A", thumbnail: "t1.jpg", url: "u1", site: "Crunchyroll" },
      ],
      airingSchedule: [],
    },
    Date.UTC(2026, 0, 1),
  );
  assert.deepEqual(
    eps.map((e) => [e.number, e.thumbnail, e.url, e.aired]),
    [
      [1, "t1.jpg", "u1", true],
      [2, "t2.jpg", "u2", true],
      [3, null, null, true],
    ],
  );
});

test("buildEpisodes ignores streaming episodes that belong to another season", () => {
  // AniList returns season 1's 25 streaming episodes on every Shingeki no Kyojin sequel.
  const leaked = Array.from({ length: 25 }, (_, i) => ({
    title: `Episode ${i + 1} - S1`,
    thumbnail: `s1-${i + 1}.jpg`,
    url: `s1-${i + 1}`,
    site: "Crunchyroll",
  }));
  const eps = buildEpisodes(
    {
      episodes: 12,
      nextAiringEpisode: null,
      streamingEpisodes: leaked,
      airingSchedule: Array.from({ length: 12 }, (_, i) => ({ episode: i + 1, airingAt: 1000 + i })),
    },
    Date.UTC(2026, 0, 1),
  );
  assert.equal(eps.length, 12);
  assert.ok(eps.every((e) => e.thumbnail === null && e.url === null && e.site === null && e.aired));
});

test("buildEpisodes marks upcoming episodes of an airing season", () => {
  const now = Date.UTC(2026, 0, 10) / 1000;
  const eps = buildEpisodes(
    {
      episodes: null,
      nextAiringEpisode: { episode: 4, airingAt: now + 3600 },
      streamingEpisodes: [],
      airingSchedule: [
        { episode: 4, airingAt: now + 3600 },
        { episode: 5, airingAt: now + 3600 * 24 * 7 },
      ],
    },
    now * 1000,
  );
  assert.deepEqual(
    eps.map((e) => [e.number, e.aired, e.airingAt]),
    [
      [1, true, null],
      [2, true, null],
      [3, true, null],
      [4, false, now + 3600],
      [5, false, now + 3600 * 24 * 7],
    ],
  );
  assert.deepEqual(buildEpisodes({ episodes: null, nextAiringEpisode: null, streamingEpisodes: [], airingSchedule: [] }, 0), []);
});

test("seasonLabel numbers seasons in Spanish", () => {
  assert.equal(seasonLabel(0), "Temporada 1");
  assert.equal(seasonLabel(2), "Temporada 3");
});

test("seasonPageTitle names the season only when the anime has several", () => {
  assert.equal(seasonPageTitle("Shingeki no Kyojin Season 2", 1, 6), "Shingeki no Kyojin Season 2 · Temporada 2");
  assert.equal(seasonPageTitle("Frieren", 0, 1), "Frieren");
  assert.equal(seasonPageTitle("Frieren", -1, 3), "Frieren");
});

test("episodePageTitle puts the episode number first", () => {
  assert.equal(episodePageTitle("Shingeki no Kyojin", 5), "Episodio 5 · Shingeki no Kyojin");
});

const ep = (number: number, thumbnail: string | null) => ({
  number, thumbnail, url: null, site: null, airingAt: null, aired: true,
});

test("fillThumbnails uses sources in priority order and never overwrites", () => {
  const eps = [ep(1, "anilist"), ep(2, null), ep(3, null), ep(4, null)];
  const first = new Map([[1, "j1"], [2, "j2"]]);
  const second = new Map([[2, "k2"], [3, "k3"]]);
  const out = fillThumbnails(eps, first, second);
  assert.deepEqual(out.map((e) => e.thumbnail), ["anilist", "j2", "k3", null]);
});

test("fillThumbnails does not mutate its input", () => {
  const eps = [ep(1, null)];
  const out = fillThumbnails(eps, new Map([[1, "x"]]));
  assert.equal(eps[0].thumbnail, null);
  assert.notEqual(out[0], eps[0]);
  assert.equal(out[0].thumbnail, "x");
  assert.equal(fillThumbnails(eps)[0].thumbnail, null);
});
