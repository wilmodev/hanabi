import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { SocialBar } from "@/components/ads/SocialBar";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { InfoModal } from "@/components/InfoModal";
import { StoreHydrator } from "@/components/StoreHydrator";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Hanabi — Anime en streaming", template: "%s · Hanabi" },
  description: "Descubre qué anime está en tendencia, qué se emite esta temporada y los mejor puntuados.",
};

export const viewport: Viewport = {
  // Lets env(safe-area-inset-*) work under the notch / home indicator.
  viewportFit: "cover",
  themeColor: "#0b0b10",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body className="font-sans max-lg:pb-[calc(84px+env(safe-area-inset-bottom))]">
        <a href="#contenido" className="absolute -left-[999px] top-2 z-100 bg-white px-3 py-2 text-black focus:left-2">
          Saltar al contenido
        </a>
        <StoreHydrator />
        {/* usePathname() is request-time data on dynamic routes (/anime/[id]); static routes resolve it at build. */}
        <Suspense fallback={<div className="fixed inset-x-0 top-0 z-50 h-17 bg-bg/95 max-lg:h-14" aria-hidden="true" />}>
          <Header />
        </Suspense>
        {children}
        <Footer />
        <InfoModal />
        <SocialBar />
      </body>
    </html>
  );
}
