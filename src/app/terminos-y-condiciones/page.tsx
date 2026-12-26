import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { socialMeta } from "@/lib/seo";

const DESCRIPTION = "Condiciones para usar Hanabi: qué es el sitio, qué responsabilidades tienes y cómo tratamos la propiedad intelectual.";

export const metadata: Metadata = {
  title: "Términos y Condiciones de Uso",
  description: DESCRIPTION,
  alternates: { canonical: "/terminos-y-condiciones" },
  ...socialMeta({ type: "website", title: "Términos y Condiciones de Uso · Hanabi", description: DESCRIPTION, path: "/terminos-y-condiciones" }),
};

export default function Page() {
  return (
    <LegalPage
      title="Términos y Condiciones de Uso"
      updated="diciembre de 2026"
      intro="Este documento establece las condiciones para usar Hanabi. Al acceder, navegar o usar el sitio aceptas estos términos. Podemos actualizarlos; la fecha de arriba indica la última versión."
      sections={[
        {
          title: "Uso del sitio",
          body: (
            <>
              <p>
                Hanabi es una interfaz para descubrir anime: muestra qué está en tendencia, qué se emite esta temporada, sus temporadas y episodios.
                <strong className="text-ink"> Hanabi no aloja, sube ni transmite archivos de video.</strong> Los tráileres se reproducen incrustados desde YouTube o Dailymotion.
              </p>
              <p>
                La información del catálogo (títulos, portadas, puntuaciones, géneros y calendario de emisión) proviene de la API pública de{" "}
                <a className="text-accent-soft underline" href="https://anilist.co">
                  AniList
                </a>
                . Los enlaces de episodios llevan a plataformas de terceros, como Crunchyroll, que tienen sus propios términos.
              </p>
            </>
          ),
        },
        {
          title: "Responsabilidad del usuario",
          body: (
            <p>
              Eres responsable del uso que hagas del sitio y de los servicios externos a los que accedas desde él, incluido el cumplimiento de las leyes de tu país y de
              los términos de cada plataforma. Algunos títulos pueden no ser aptos para todas las edades: revisa la información de cada anime antes de verlo.
            </p>
          ),
        },
        {
          title: "Propiedad intelectual",
          body: (
            <p>
              Hanabi no reclama la propiedad de ninguna obra. Los nombres, imágenes, marcas y logotipos de cada anime pertenecen a sus respectivos titulares y se
              muestran tal como los provee AniList, solo con fines informativos. Si eres titular de derechos y quieres que retiremos algo, contáctanos y lo vamos a
              revisar.
            </p>
          ),
        },
        {
          title: "Servicios de terceros",
          body: (
            <p>
              El sitio depende de AniList para los datos y enlaza a plataformas de streaming. No controlamos su disponibilidad ni su contenido, y cada servicio
              es responsable de sus propias políticas. Hanabi muestra publicidad de terceros (Adsterra). Para saber qué datos se guardan, lee la{" "}
              <Link className="text-accent-soft underline" href="/politica-de-privacidad">
                Política de Privacidad
              </Link>
              .
            </p>
          ),
        },
        {
          title: "Modificaciones",
          body: <p>Podemos modificar estos términos en cualquier momento. Te recomendamos revisarlos de vez en cuando; la fecha de actualización está al principio.</p>,
        },
        {
          title: "Aceptación",
          body: <p>Seguir usando el sitio implica que aceptas estos términos. Si no estás de acuerdo con alguna parte, por favor no uses Hanabi.</p>,
        },
      ]}
    />
  );
}
