import { test } from "node:test";
import assert from "node:assert/strict";
import { buildKeywords, descriptionOrFallback, fallbackDescription, siteUrl, socialMeta, truncateDescription } from "./seo.ts";

test("siteUrl: NEXT_PUBLIC_SITE_URL wins over the Vercel URL", () => {
  assert.equal(
    siteUrl({ NEXT_PUBLIC_SITE_URL: "https://hanabi.example", VERCEL_PROJECT_PRODUCTION_URL: "hanabi-lime.vercel.app" }),
    "https://hanabi.example",
  );
});

test("siteUrl: falls back to the Vercel production URL, then to localhost", () => {
  assert.equal(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "hanabi-lime.vercel.app" }), "https://hanabi-lime.vercel.app");
  assert.equal(siteUrl({}), "http://localhost:3000");
  assert.equal(siteUrl({ NEXT_PUBLIC_SITE_URL: "  ", VERCEL_PROJECT_PRODUCTION_URL: "" }), "http://localhost:3000");
});

test("siteUrl strips trailing slashes and adds https:// when the scheme is missing", () => {
  assert.equal(siteUrl({ NEXT_PUBLIC_SITE_URL: "https://hanabi.example/" }), "https://hanabi.example");
  assert.equal(siteUrl({ NEXT_PUBLIC_SITE_URL: "https://hanabi.example//" }), "https://hanabi.example");
  assert.equal(siteUrl({ NEXT_PUBLIC_SITE_URL: "hanabi.example/" }), "https://hanabi.example");
  assert.equal(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "hanabi-lime.vercel.app/" }), "https://hanabi-lime.vercel.app");
});

test("truncateDescription leaves short text unchanged (whitespace collapsed)", () => {
  assert.equal(truncateDescription("A short synopsis."), "A short synopsis.");
  assert.equal(truncateDescription("  two   spaces\n here "), "two spaces here");
  assert.equal(truncateDescription("x".repeat(160)), "x".repeat(160));
});

test("truncateDescription cuts long text at a word boundary with an ellipsis, within 160 chars", () => {
  const long = "palabra ".repeat(50).trim();
  const out = truncateDescription(long);
  assert.ok(out.endsWith("…"));
  assert.ok(out.length <= 160 && out.length >= 150, String(out.length));
  assert.match(out.slice(0, -1), /^(palabra )*palabra$/);
  assert.equal(truncateDescription("Hello, world; this is it. ".repeat(10)).includes(",…"), false);
});

test("truncateDescription hard-cuts a single huge word and honours a custom limit", () => {
  const out = truncateDescription("x".repeat(400));
  assert.equal(out.length, 160);
  assert.ok(out.endsWith("…"));
  assert.equal(truncateDescription("one two three four", 10), "one two…");
});

test("descriptionOrFallback yields the fallback for empty or whitespace-only text", () => {
  assert.equal(descriptionOrFallback("", "fb"), "fb");
  assert.equal(descriptionOrFallback("   \n\t ", "fb"), "fb");
  assert.equal(descriptionOrFallback("text", "fb"), "text");
});

test("fallbackDescription builds the Spanish sentence, skipping a missing year", () => {
  assert.equal(fallbackDescription("Frieren", 2023, "Serie"), "Mira todos los episodios de Frieren (2023, Serie) en Hanabi.");
  assert.equal(fallbackDescription("Frieren", null, "Serie"), "Mira todos los episodios de Frieren (Serie) en Hanabi.");
});

test("buildKeywords dedupes case-insensitively and drops empty entries", () => {
  assert.deepEqual(buildKeywords(["Frieren", "frieren", " ", null, "Sousou no Frieren", "anime"]), ["Frieren", "Sousou no Frieren", "anime"]);
});

test("socialMeta repeats siteName/locale and mirrors the data into Twitter", () => {
  const m = socialMeta({
    type: "video.tv_show",
    title: "Frieren · Hanabi",
    description: "desc",
    path: "/anime/1",
    image: { url: "https://s4.anilist.co/c.jpg", alt: "Portada" },
  });
  assert.deepEqual(m.openGraph, {
    type: "video.tv_show",
    siteName: "Hanabi",
    locale: "es_ES",
    title: "Frieren · Hanabi",
    description: "desc",
    url: "/anime/1",
    images: [{ url: "https://s4.anilist.co/c.jpg", alt: "Portada" }],
  });
  assert.deepEqual(m.twitter, {
    card: "summary_large_image",
    title: "Frieren · Hanabi",
    description: "desc",
    images: [{ url: "https://s4.anilist.co/c.jpg", alt: "Portada" }],
  });
  assert.equal("images" in socialMeta({ type: "website", title: "t", description: "d", path: "/" }).openGraph, false);
});
