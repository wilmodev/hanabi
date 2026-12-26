"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouteVisible } from "@/components/useRouteVisible";
import { ADS_ENABLED, BANNER_EMPTY_MESSAGE, BANNER_SANDBOX, bannerSrcDoc, bannerUnit } from "@/lib/ads";
import { AdLabel } from "./AdLabel";

const WIDE = "(min-width: 768px)"; // Tailwind `md`

function subscribe(onChange: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Responsive Adsterra banner: 728x90 from `md` up, 320x50 below.
 *
 * Only the matching unit is ever mounted. Hiding two iframes with CSS is not enough: `display:none`
 * plus `loading="lazy"` is not guaranteed to defer loading in every browser, and the wrong unit would
 * fetch its script. So the viewport is read with matchMedia instead; the server snapshot is `null`
 * (no iframe in the HTML), which keeps hydration identical, and the iframe mounts after hydration.
 * The wrapper reserves the height of each size with CSS so mounting causes no layout shift.
 *
 * The iframe also unmounts while the route is hidden (Activity), so a hidden page never loads ads.
 */
export function BannerAd({ className = "" }: { className?: string }) {
  if (!ADS_ENABLED) return null;
  return <BannerSlot className={className} />;
}

function BannerSlot({ className }: { className: string }) {
  const visible = useRouteVisible();
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => null,
  );
  const [emptyKey, setEmptyKey] = useState<string | null>(null);
  const unit = wide === null ? null : bannerUnit(wide);
  const active = visible && unit !== null;
  const empty = unit !== null && emptyKey === unit.key;

  return (
    <div
      data-ad="banner"
      className={`${className} my-8 flex flex-col items-center ${empty ? "hidden" : "min-h-[calc(50px+1.75rem)] md:min-h-[calc(90px+1.75rem)]"}`}
    >
      <AdLabel />
      {active && <BannerFrame key={unit.key} unit={unit} onEmpty={() => setEmptyKey(unit.key)} />}
    </div>
  );
}

function BannerFrame({ unit, onEmpty }: { unit: ReturnType<typeof bannerUnit>; onEmpty: () => void }) {
  const [frame, setFrame] = useState<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!frame) return;
    // The frame is an opaque origin (see BANNER_SANDBOX), so it reports emptiness itself (bannerSrcDoc probe).
    // Accept the message only from this frame's own window.
    function onMessage(event: MessageEvent) {
      if (event.source === frame?.contentWindow && event.data === BANNER_EMPTY_MESSAGE) onEmpty();
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frame, onEmpty]);

  return (
    <iframe
      ref={setFrame}
      title="Publicidad"
      loading="lazy"
      width={unit.width}
      height={unit.height}
      srcDoc={bannerSrcDoc(unit)}
      sandbox={BANNER_SANDBOX}
      className="block max-w-full border-0"
      style={{ width: unit.width, height: unit.height }}
    />
  );
}
