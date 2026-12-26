import type { Metadata } from "next";
import { BannerAd } from "@/components/ads/BannerAd";
import { NativeAd } from "@/components/ads/NativeAd";
import { AllAnime } from "@/components/AllAnime";
import { AnimeCard } from "@/components/AnimeCard";
import { Hero } from "@/components/Hero";
import { LoadError } from "@/components/LoadError";
import { Row } from "@/components/Row";
import { getHomeData, getPopular, type HomeData, type PopularPage } from "@/lib/anilist";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  let data: HomeData;
  let popular: PopularPage;
  try {
    [data, popular] = await Promise.all([getHomeData(), getPopular(1)]);
  } catch (error) {
    return <LoadError error={error} />;
  }

  // Top 10 trending in rank order (so "N.º X en tendencia" stays true); slides without a banner use the cover.
  const heroSlides = data.trending.slice(0, 10);

  return (
    <>
      <Hero slides={heroSlides} />
      <main id="contenido" className="relative z-5 md:-mt-10">
        <Row id="temporada" title="En emisión esta temporada">
          {data.season.map((a) => <AnimeCard key={a.id} anime={a} />)}
        </Row>
        <NativeAd className="mx-[4vw] -mt-6 max-md:-mt-4" />
        <Row id="mejores" title="Los mejor puntuados de la historia">
          {data.topRated.map((a) => <AnimeCard key={a.id} anime={a} />)}
        </Row>
        <AllAnime initial={popular} />
        <BannerAd className="mx-[4vw]" />
      </main>
    </>
  );
}
