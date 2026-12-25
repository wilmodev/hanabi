"use client";

import { useLayoutEffect, useState } from "react";

/**
 * True while the route is on screen.
 *
 * With cacheComponents, Next.js hides visited routes in <Activity mode="hidden"> instead of
 * unmounting them, and a hidden <iframe> keeps playing. Blanking its `src` is not enough: every
 * iframe navigation adds a session-history entry, so the browser's Back button would reload the
 * hidden player instead of leaving the page. Render players only while this is true so the iframe
 * element itself is removed (taking its history entries with it) and recreated on return.
 */
export function useRouteVisible(): boolean {
  const [visible, setVisible] = useState(false);
  useLayoutEffect(() => {
    // Activity visibility has no subscription API: these effects mounting/unmounting are the signal.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisible(true);
    return () => setVisible(false);
  }, []);
  return visible;
}
