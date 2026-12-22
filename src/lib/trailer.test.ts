import { test } from "node:test";
import assert from "node:assert/strict";
import { trailerEmbedUrl } from "./trailer.ts";

test("trailerEmbedUrl builds privacy-enhanced YouTube and Dailymotion embeds with autoplay", () => {
  assert.equal(
    trailerEmbedUrl({ id: "dQw4w9WgXcQ", site: "youtube" }),
    "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&modestbranding=1&playsinline=1",
  );
  assert.equal(trailerEmbedUrl({ id: "x7tgad0", site: "dailymotion" }), "https://www.dailymotion.com/embed/video/x7tgad0?autoplay=1");
});

test("trailerEmbedUrl rejects missing trailers, unknown sites and unsafe ids", () => {
  assert.equal(trailerEmbedUrl(null), null);
  assert.equal(trailerEmbedUrl({ id: "abc", site: "vimeo" }), null);
  assert.equal(trailerEmbedUrl({ id: "abc\"><script>", site: "youtube" }), null);
  assert.equal(trailerEmbedUrl({ id: "../../x", site: "youtube" }), null);
  assert.equal(trailerEmbedUrl({ id: "", site: "youtube" }), null);
});

test("trailerEmbedUrl trims stray whitespace AniList sometimes leaves in ids", () => {
  assert.equal(
    trailerEmbedUrl({ id: "LHtdKWJdif4\t", site: "youtube" }),
    "https://www.youtube-nocookie.com/embed/LHtdKWJdif4?autoplay=1&rel=0&modestbranding=1&playsinline=1",
  );
  assert.equal(trailerEmbedUrl({ id: " x7tgad0 ", site: " Dailymotion" }), "https://www.dailymotion.com/embed/video/x7tgad0?autoplay=1");
});
