import { test } from "node:test";
import assert from "node:assert/strict";
import { ADS, adsEnabled, BANNER_EMPTY_AFTER_MS, BANNER_EMPTY_MESSAGE, BANNER_SANDBOX, bannerSrcDoc, bannerUnit } from "./ads.ts";

test("ads are enabled only in production with the flag not set to off", () => {
  assert.equal(adsEnabled("production", undefined), true);
  assert.equal(adsEnabled("production", ""), true);
  assert.equal(adsEnabled("production", "on"), true);
  assert.equal(adsEnabled("production", "off"), false);
});

test("ads are disabled outside production regardless of the flag", () => {
  assert.equal(adsEnabled("development", undefined), false);
  assert.equal(adsEnabled("development", "on"), false);
  assert.equal(adsEnabled("test", undefined), false);
  assert.equal(adsEnabled(undefined, undefined), false);
});

test("the config holds the four Adsterra units", () => {
  assert.equal(ADS.socialBar.src, "https://bauval.org/14/e3940308fc7bd8babcf16cbfa3d19fff");
  assert.equal(ADS.native.src, "https://bauval.org/21/96b24650e8c034ca61036697c2c21a89");
  assert.equal(ADS.native.containerId, "container-96b24650e8c034ca61036697c2c21a89");
  assert.deepEqual([ADS.banner320.key, ADS.banner320.width, ADS.banner320.height], ["81ffb865b531aeb117938ad77f81a327", 320, 50]);
  assert.deepEqual([ADS.banner728.key, ADS.banner728.width, ADS.banner728.height], ["006a9e0b586594587688c0d2945eb9b9", 728, 90]);
});

test("bannerUnit picks 728x90 on wide screens and 320x50 otherwise", () => {
  assert.equal(bannerUnit(true), ADS.banner728);
  assert.equal(bannerUnit(false), ADS.banner320);
});

test("bannerSrcDoc sets atOptions before loading the matching invoke script", () => {
  for (const unit of [ADS.banner320, ADS.banner728]) {
    const doc = bannerSrcDoc(unit);
    const opts = doc.indexOf("atOptions");
    const invoke = doc.indexOf(unit.src);
    assert.ok(opts >= 0 && invoke > opts, "atOptions precedes the invoke script");
    assert.ok(doc.includes(JSON.stringify(unit.key)));
    assert.ok(doc.includes(`"format":"iframe"`));
    assert.ok(doc.includes(`"height":${unit.height}`) && doc.includes(`"width":${unit.width}`));
    assert.ok(doc.includes('data-cfasync="false"'));
    assert.equal(doc.split(unit.src).length, 2, "the invoke script is loaded once");
  }
});

test("banner iframes never get allow-same-origin (third-party script must stay an opaque origin)", () => {
  assert.doesNotMatch(BANNER_SANDBOX, /allow-same-origin/);
  assert.doesNotMatch(BANNER_SANDBOX, /allow-top-navigation/);
  assert.match(BANNER_SANDBOX, /allow-scripts/);
});

test("banner srcDoc reports an empty frame to the parent with postMessage", () => {
  const doc = bannerSrcDoc(bannerUnit(true));
  assert.ok(doc.includes(`parent.postMessage(${JSON.stringify(BANNER_EMPTY_MESSAGE)},"*")`));
  assert.ok(doc.includes(String(BANNER_EMPTY_AFTER_MS)));
});
