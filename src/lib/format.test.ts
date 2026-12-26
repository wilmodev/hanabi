import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cleanDescription,
  currentSeason,
  displayTitle,
  formatLabel,
  statusLabel,
  translateGenre,
} from "./format.ts";

test("currentSeason maps months to AniList seasons", () => {
  assert.deepEqual(currentSeason(new Date(2026, 0, 15)), { season: "WINTER", year: 2026 });
  assert.deepEqual(currentSeason(new Date(2026, 3, 1)), { season: "SPRING", year: 2026 });
  assert.deepEqual(currentSeason(new Date(2026, 6, 31)), { season: "SUMMER", year: 2026 });
  assert.deepEqual(currentSeason(new Date(2026, 11, 31)), { season: "FALL", year: 2026 });
});

test("displayTitle uses romaji (how Spanish-speaking fans know titles), falls back to English", () => {
  assert.equal(displayTitle({ english: "Frieren", romaji: "Sousou no Frieren" }), "Sousou no Frieren");
  assert.equal(displayTitle({ english: "Frieren", romaji: "" }), "Frieren");
});

test("formatLabel and translateGenre speak Spanish", () => {
  assert.equal(formatLabel("TV", 28), "Serie · 28 episodios");
  assert.equal(formatLabel("TV", 1), "Serie · 1 episodio");
  assert.equal(formatLabel("MOVIE", 1), "Película");
  assert.equal(formatLabel("ONA", null), "ONA");
  assert.equal(translateGenre("Slice of Life"), "Recuentos de la vida");
  assert.equal(translateGenre("Mecha"), "Mecha");
});

test("statusLabel translates AniList statuses", () => {
  assert.equal(statusLabel("RELEASING"), "En emisión");
  assert.equal(statusLabel("FINISHED"), "Finalizado");
  assert.equal(statusLabel("NOT_YET_RELEASED"), "Próximamente");
  assert.equal(statusLabel("HIATUS"), "En pausa");
  assert.equal(statusLabel("WHATEVER"), "WHATEVER");
});

test("cleanDescription turns AniList markup into plain paragraphs", () => {
  assert.deepEqual(
    cleanDescription("Eren <i>swears</i> revenge.<br><br>\n~!Spoiler here!~ He joins the <b>Survey Corps</b>.\n<br><br>\n(Source: Crunchyroll)"),
    ["Eren swears revenge.", "He joins the Survey Corps."],
  );
  assert.deepEqual(cleanDescription("A &amp; B &quot;quoted&quot; &#039;x&#039;"), [`A & B "quoted" 'x'`]);
  assert.deepEqual(cleanDescription(null), []);
  assert.deepEqual(cleanDescription("  <br> "), []);
});
