/** Adsterra units. Pure data and helpers: no Next or React imports, so `npm test` can load it. */

export const ADS = {
  /** One per app, loaded from the root layout. */
  socialBar: {
    kind: "social-bar",
    src: "https://bauval.org/14/e3940308fc7bd8babcf16cbfa3d19fff",
  },
  /** The container id is fixed by Adsterra, so a route may render at most one. */
  native: {
    kind: "native",
    src: "https://bauval.org/21/96b24650e8c034ca61036697c2c21a89",
    containerId: "container-96b24650e8c034ca61036697c2c21a89",
  },
  banner320: {
    kind: "banner",
    src: "https://bauval.org/22/81ffb865b531aeb117938ad77f81a327",
    key: "81ffb865b531aeb117938ad77f81a327",
    width: 320,
    height: 50,
  },
  banner728: {
    kind: "banner",
    src: "https://bauval.org/22/006a9e0b586594587688c0d2945eb9b9",
    key: "006a9e0b586594587688c0d2945eb9b9",
    width: 728,
    height: 90,
  },
} as const;

export type BannerUnit = typeof ADS.banner320 | typeof ADS.banner728;

/** Ads run only in production builds, and `NEXT_PUBLIC_ADS=off` turns them off there too. */
export function adsEnabled(nodeEnv: string | undefined, flag: string | undefined): boolean {
  return nodeEnv === "production" && flag !== "off";
}

/**
 * Both variables are read as literal `process.env.X` accesses so Next inlines them at build time:
 * server and client then agree, which keeps hydration identical.
 */
export const ADS_ENABLED = adsEnabled(process.env.NODE_ENV, process.env.NEXT_PUBLIC_ADS);

/** 728x90 from the `md` breakpoint (768px) up, 320x50 below it. */
export function bannerUnit(wide: boolean): BannerUnit {
  return wide ? ADS.banner728 : ADS.banner320;
}

/** Document for the banner's own iframe: `atOptions` is a global, so each unit gets its own window. */
/**
 * Sandbox for banner iframes. Deliberately WITHOUT allow-same-origin: a srcDoc iframe inherits Hanabi's
 * origin, and allow-scripts + allow-same-origin would let the third-party ad script read and change the
 * page, its storage ("Mi lista") and even remove its own sandbox. The frame stays an opaque origin.
 * allow-popups + allow-popups-to-escape-sandbox: an ad click opens the advertiser in a normal new tab.
 * No allow-top-navigation, so an ad can never redirect Hanabi itself.
 */
export const BANNER_SANDBOX = "allow-scripts allow-popups allow-popups-to-escape-sandbox";

/** Give up on an empty banner after this long (ad blocked, no fill): the placement then collapses. */
export const BANNER_EMPTY_AFTER_MS = 8000;

/** Message the in-frame probe posts to the parent; the parent cannot read an opaque-origin frame. */
export const BANNER_EMPTY_MESSAGE = "hanabi-ad-empty";

export function bannerSrcDoc(unit: BannerUnit): string {
  const atOptions = JSON.stringify({ key: unit.key, format: "iframe", height: unit.height, width: unit.width, params: {} });
  // Our own probe runs inside the frame, where it can see what the ad rendered, and tells the parent
  // when nothing but scripts is there, so the placement collapses without reading the frame from outside.
  const probe = `setTimeout(function(){if(!document.body.querySelector(":scope > :not(script)"))parent.postMessage(${JSON.stringify(BANNER_EMPTY_MESSAGE)},"*")},${BANNER_EMPTY_AFTER_MS});`;
  return [
    "<!doctype html><html><head><meta charset=\"utf-8\"><style>html,body{margin:0;background:transparent;overflow:hidden}</style></head><body>",
    `<script>atOptions = ${atOptions};</script>`,
    `<script data-cfasync="false" src="${unit.src}"></script>`,
    `<script>${probe}</script>`,
    "</body></html>",
  ].join("");
}
