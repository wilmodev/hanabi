import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "s4.anilist.co", pathname: "/file/anilistcdn/**" },
      // Episode thumbnails from AniList's streamingEpisodes
      { protocol: "https", hostname: "**.crunchyroll.com" },
    ],
  },
};

export default nextConfig;
