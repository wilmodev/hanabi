import Script from "next/script";
import { ADS, ADS_ENABLED } from "@/lib/ads";

/** The single Social Bar, mounted once from the root layout. Renders nothing when ads are disabled. */
export function SocialBar() {
  if (!ADS_ENABLED) return null;
  return <Script src={ADS.socialBar.src} strategy="lazyOnload" data-cfasync="false" />;
}
