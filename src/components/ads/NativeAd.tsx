"use client";

import { useEffect, useRef, useState } from "react";
import { useRouteVisible } from "@/components/useRouteVisible";
import { ADS, ADS_ENABLED } from "@/lib/ads";
import { AdLabel } from "./AdLabel";

/**
 * Adsterra Native Banner. Its container id is fixed, so render at most ONE per route.
 *
 * With cacheComponents, visited routes stay mounted but hidden (Activity) and their effects clean up.
 * The container is therefore only rendered while the route is visible, and the injected script and its
 * output are removed on hide: a hidden route never keeps a second element with the same id.
 *
 * The wrapper has no height (and no margin) until the container actually has content, so a blocked
 * or empty ad leaves no gap.
 */
export function NativeAd({ className = "" }: { className?: string }) {
  if (!ADS_ENABLED) return null;
  return <NativeAdSlot className={className} />;
}

function NativeAdSlot({ className }: { className: string }) {
  const visible = useRouteVisible();
  const wrapper = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    const box = container.current;
    const host = wrapper.current;
    if (!visible || !box || !host) return;

    // Content arrives asynchronously; the container's height is the signal that something rendered.
    const observer = new ResizeObserver(() => setFilled(box.offsetHeight > 0));
    observer.observe(box);

    const script = document.createElement("script");
    script.async = true;
    script.setAttribute("data-cfasync", "false");
    script.src = ADS.native.src;
    host.appendChild(script);

    return () => {
      observer.disconnect();
      script.remove();
      box.replaceChildren();
      // The next route can mount its container before React drops this one: free the id right away.
      box.removeAttribute("id");
      setFilled(false);
    };
  }, [visible]);

  return (
    <div ref={wrapper} data-ad="native" data-filled={filled} className={filled ? `${className} my-8` : "h-0 overflow-hidden"}>
      <AdLabel />
      {visible && <div ref={container} id={ADS.native.containerId} />}
    </div>
  );
}
