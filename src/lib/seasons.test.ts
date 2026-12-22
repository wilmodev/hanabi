import { test } from "node:test";
import assert from "node:assert/strict";
import { buildEpisodes, buildSeasonChain, parseEpisodeNumber, seasonLabel } from "./seasons.ts";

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
