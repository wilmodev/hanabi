import { test } from "node:test";
import assert from "node:assert/strict";
import { parseJikanEpisodes, parseKitsuEpisodes, parseKitsuMapping } from "./episode-thumbs.ts";

test("parseKitsuMapping prefers the included anime", () => {
  const json = {
    data: [{ relationships: { item: { data: { id: "999", type: "manga" } } } }],
    included: [{ type: "episode", id: "1" }, { type: "anime", id: "8671" }],
  };
  assert.equal(parseKitsuMapping(json), "8671");
});

test("parseKitsuMapping falls back to the relationship and tolerates junk", () => {
  const json = { data: [{ relationships: { item: { data: { id: "7442", type: "anime" } } } }] };
  assert.equal(parseKitsuMapping(json), "7442");
  assert.equal(parseKitsuMapping({ data: [] }), null);
  assert.equal(parseKitsuMapping({ data: [{}], included: [] }), null);
  assert.equal(parseKitsuMapping(null), null);
  assert.equal(parseKitsuMapping("nope"), null);
});

test("parseKitsuEpisodes picks original ?? large ?? medium ?? small", () => {
  const json = {
    data: [
      { attributes: { number: 1, thumbnail: { original: "o1", large: "l1" } } },
      { attributes: { number: 2, thumbnail: { large: "l2", small: "s2" } } },
      { attributes: { number: 3, thumbnail: { medium: "m3", small: "s3" } } },
      { attributes: { number: 4, thumbnail: { small: "s4", tiny: "t4" } } },
    ],
  };
  assert.deepEqual([...parseKitsuEpisodes(json)], [[1, "o1"], [2, "l2"], [3, "m3"], [4, "s4"]]);
});

test("parseKitsuEpisodes skips null thumbnails, tiny-only, and missing fields", () => {
  const json = {
    data: [
      { attributes: { number: 1, thumbnail: null } },
      { attributes: { number: 2, thumbnail: { tiny: "t" } } },
      { attributes: { thumbnail: { original: "x" } } },
      { attributes: { number: 4, thumbnail: { original: "" } } },
      {},
      { attributes: { number: 5, thumbnail: { original: "o5" } } },
    ],
  };
  assert.deepEqual([...parseKitsuEpisodes(json)], [[5, "o5"]]);
  assert.equal(parseKitsuEpisodes(undefined).size, 0);
  assert.equal(parseKitsuEpisodes({ data: "x" }).size, 0);
});

const jk = (episode: unknown, url: unknown) => ({ episode, images: { jpg: { image_url: url } } });

test("parseJikanEpisodes reads episode numbers and image urls", () => {
  const json = {
    data: [
      jk("Episode 3", "https://cdn.myanimelist.net/images/anime/1/3.jpg"),
      jk("Episode 1", "https://cdn.myanimelist.net/images/anime/1/1.jpg"),
    ],
    pagination: { has_next_page: false },
  };
  assert.deepEqual([...parseJikanEpisodes(json)], [
    [3, "https://cdn.myanimelist.net/images/anime/1/3.jpg"],
    [1, "https://cdn.myanimelist.net/images/anime/1/1.jpg"],
  ]);
});

test("parseJikanEpisodes ignores placeholders, empties and malformed rows", () => {
  const json = {
    data: [
      jk("Episode 1", "https://cdn.myanimelist.net/images/icon_video.png"),
      jk("Episode 2", "https://cdn.myanimelist.net/images/episodes/videos/placeholder.jpg"),
      jk("Episode 3", ""),
      jk("Episode 4", null),
      jk("Special", "https://cdn.myanimelist.net/images/anime/1/x.jpg"),
      jk(5, "https://cdn.myanimelist.net/images/anime/1/y.jpg"),
      { episode: "Episode 6" },
      null,
      jk("Episode 7", "https://cdn.myanimelist.net/images/anime/1/7.jpg"),
    ],
  };
  assert.deepEqual([...parseJikanEpisodes(json)], [[7, "https://cdn.myanimelist.net/images/anime/1/7.jpg"]]);
  assert.equal(parseJikanEpisodes({}).size, 0);
  assert.equal(parseJikanEpisodes(null).size, 0);
});
