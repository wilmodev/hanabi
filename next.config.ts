import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Every `quality` passed to <Image> must be listed (blurred backdrops use 40 and 50).
    qualities: [40, 50, 75],
    remotePatterns: [
      { protocol: "https", hostname: "s4.anilist.co", pathname: "/file/anilistcdn/**" },
      // Episode thumbnails from AniList's streamingEpisodes
      { protocol: "https", hostname: "**.crunchyroll.com" },
      // Fallback episode thumbnails (Kitsu, MyAnimeList via Jikan)
      { protocol: "https", hostname: "media.kitsu.app" },
      { protocol: "https", hostname: "cdn.myanimelist.net" },
    ],
  },
};

export default nextConfig;
