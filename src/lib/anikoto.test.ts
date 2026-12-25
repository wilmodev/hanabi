import { test } from "node:test";
import assert from "node:assert/strict";
import { episodeResponse, parsePositiveId, pickAnikotoId, pickEpisodeEmbedId } from "./anikoto.ts";

const series = (episodes: unknown) => ({ ok: true, data: { anime: { id: 2 }, episodes } });

test("pickEpisodeEmbedId returns the episode_embed_id of the requested episode", () => {
  const body = series([
    { number: 1, episode_embed_id: "130032" },
    { number: 12, episode_embed_id: "130043" },
  ]);
  assert.equal(pickEpisodeEmbedId(body, 12), 130043);
  assert.equal(pickEpisodeEmbedId(body, 1), 130032);
});

test("pickEpisodeEmbedId returns null when the episode is missing or has no valid id", () => {
  const body = series([
    { number: 1, episode_embed_id: "130032" },
    { number: 2, episode_embed_id: null },
    { number: 3, episode_embed_id: "12a" },
    { number: 4, episode_embed_id: "" },
  ]);
  assert.equal(pickEpisodeEmbedId(body, 5), null);
  assert.equal(pickEpisodeEmbedId(body, 2), null);
  assert.equal(pickEpisodeEmbedId(body, 3), null);
  assert.equal(pickEpisodeEmbedId(body, 4), null);
});

test("pickEpisodeEmbedId accepts a numeric episode_embed_id", () => {
  assert.equal(pickEpisodeEmbedId(series([{ number: 7, episode_embed_id: 555 }]), 7), 555);
});

test("pickEpisodeEmbedId returns null for an unexpected body", () => {
  assert.equal(pickEpisodeEmbedId(null, 1), null);
  assert.equal(pickEpisodeEmbedId({ ok: false, error: "Series not found", code: "not_found" }, 1), null);
  assert.equal(pickEpisodeEmbedId({ ok: true, data: { episodes: "nope" } }, 1), null);
});

test("pickAnikotoId prefers the regular release over any uncensored one", () => {
  assert.equal(pickAnikotoId([{ id: 4728, title: "Isuca" }, { id: 7040, title: "Isuca (Uncensored)" }]), 4728);
  assert.equal(
    pickAnikotoId([{ id: 5684, title: "World's End Harem (Uncensored)" }, { id: 7039, title: "World's End Harem" }]),
    7039,
  );
  assert.equal(
    pickAnikotoId([{ id: 5924, title: "Chained Soldier [Uncensored]" }, { id: 6245, title: "Chained Soldier" }]),
    6245,
  );
  assert.equal(
    pickAnikotoId([{ id: 10, title: "Please Put Them On, Takamine-san [UNCENSORED]" }, { id: 20, title: "Please Put Them On, Takamine-san" }]),
    20,
  );
});

test("pickAnikotoId falls back to the lowest id, and to null for no rows", () => {
  assert.equal(pickAnikotoId([{ id: 9, title: "A" }, { id: 3, title: "A (TV)" }]), 3);
  assert.equal(pickAnikotoId([{ id: 8, title: "Only [Uncensored]" }]), 8);
  assert.equal(pickAnikotoId([]), null);
});

const json = async (res: Response) => ({ status: res.status, body: await res.json() });

test("episodeResponse returns 200 with the ids when the episode is found", async () => {
  const res = await episodeResponse("173693", "12", async () => ({ anikotoId: 2, episodeEmbedId: 130043 }));
  assert.deepEqual(await json(res), {
    status: 200,
    body: { anilistId: 173693, episode: 12, anikotoId: 2, episodeEmbedId: 130043 },
  });
});

test("episodeResponse returns 400 for invalid ids without running the lookup", async () => {
  for (const [a, e] of [["abc", "1"], ["173693", "0"], ["173693", "1.5"]]) {
    let called = false;
    const res = await episodeResponse(a, e, async () => {
      called = true;
      return null;
    });
    assert.deepEqual(await json(res), {
      status: 400,
      body: { error: "anilistId y episode deben ser enteros positivos" },
    });
    assert.equal(called, false);
  }
});

test("episodeResponse returns 404 when the episode is not found", async () => {
  const res = await episodeResponse("173693", "13", async () => null);
  assert.deepEqual(await json(res), { status: 404, body: { error: "Episodio no encontrado en Anikoto" } });
});

test("episodeResponse returns 502 when the lookup rejects with a plain Error", async () => {
  const original = console.error;
  console.error = () => {};
  try {
    const res = await episodeResponse("173693", "12", async () => {
      throw new Error("connect ECONNREFUSED 127.0.0.1:3999");
    });
    assert.deepEqual(await json(res), {
      status: 502,
      body: { error: "No se pudo consultar animesdb o la API de Anikoto" },
    });
  } finally {
    console.error = original;
  }
});

test("parsePositiveId accepts only positive integers", () => {
  assert.equal(parsePositiveId("173693"), 173693);
  assert.equal(parsePositiveId("1"), 1);
  assert.equal(parsePositiveId("0"), null);
  assert.equal(parsePositiveId("-3"), null);
  assert.equal(parsePositiveId("1.5"), null);
  assert.equal(parsePositiveId("1e3"), null);
  assert.equal(parsePositiveId("abc"), null);
  assert.equal(parsePositiveId(""), null);
  assert.equal(parsePositiveId("99999999999"), null);
});
