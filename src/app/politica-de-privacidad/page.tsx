import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { socialMeta } from "@/lib/seo";

const DESCRIPTION = "Qué datos se guardan en Hanabi, dónde y para qué: sin cuentas, sin analítica y con tu lista guardada solo en tu navegador.";

export const metadata: Metadata = {
  title: "Política de Privacidad",
  description: DESCRIPTION,
  alternates: { canonical: "/politica-de-privacidad" },
  ...socialMeta({ type: "website", title: "Política de Privacidad · Hanabi", description: DESCRIPTION, path: "/politica-de-privacidad" }),
};

export default function Page() {
  return (
    <LegalPage
      title="Política de Privacidad"
      updated="diciembre de 2026"
      intro="En Hanabi nos tomamos en serio tu privacidad. Esta política explica qué datos se guardan, dónde y para qué. La versión corta: no tenemos cuentas, no usamos cookies de seguimiento propias y tu lista se queda en tu navegador. Los tráileres se reproducen desde YouTube o Dailymotion."
      sections={[
        {
          title: "Información que se guarda",
          body: (
            <>
              <p>
                <strong className="text-ink">En tu navegador:</strong> lo que agregas a “Mi lista” y los “Me gusta” se guardan en el almacenamiento local
                (localStorage) de tu dispositivo. No se envían a ningún servidor nuestro y desaparecen si borras los datos del sitio.
              </p>
              <p>
                <strong className="text-ink">En el servidor:</strong> como cualquier sitio web, el servidor que aloja Hanabi puede registrar datos técnicos de cada
                visita (dirección IP, navegador, página pedida y fecha) en sus registros de funcionamiento.
              </p>
            </>
          ),
        },
        {
          title: "Uso de la información",
          body: (
            <p>
              Tu lista se usa solo para mostrártela a ti. Los registros técnicos sirven para mantener el sitio funcionando y detectar errores. No vendemos ni
              compartimos datos personales, salvo que una ley nos obligue.
            </p>
          ),
        },
        {
          title: "Servicios de terceros",
          body: (
            <>
              <p>
                Hanabi no usa Google Analytics ni otras herramientas de analítica. Las imágenes y los datos del catálogo provienen de{" "}
                <a className="text-accent-soft underline" href="https://anilist.co/terms">
                  AniList
                </a>{" "}
                y se sirven a través de nuestro servidor.
              </p>
              <p>
                <strong className="text-ink">Tráileres:</strong> la página de reproducción incrusta el tráiler desde YouTube (en su modo de privacidad
                mejorada, youtube-nocookie.com) o desde Dailymotion. Al reproducirlo, ese servicio puede recibir tu dirección IP y usar cookies según su
                propia política de privacidad.
              </p>
              <p>
                Cuando abres un episodio sales hacia una plataforma externa, como Crunchyroll, que aplica su propia política de privacidad y sus propias cookies.
              </p>
            </>
          ),
        },
        {
          title: "Publicidad",
          body: (
            <>
              <p>
                Los anuncios de Hanabi los sirve{" "}
                <a className="text-accent-soft underline" href="https://adsterra.com/privacy-policy/">
                  Adsterra
                </a>
                , que puede usar cookies y tecnologías similares según su propia política de privacidad. No controlamos qué datos recoge.
              </p>
              <p>Si usas un bloqueador de anuncios, simplemente no verás la publicidad; el resto del sitio funciona igual.</p>
            </>
          ),
        },
        {
          title: "Seguridad",
          body: (
            <p>
              El sitio se sirve por HTTPS. Aun así, ningún método de transmisión o almacenamiento es completamente seguro. Como tu lista vive en tu dispositivo,
              cualquier persona con acceso a ese navegador puede verla.
            </p>
          ),
        },
        {
          title: "Cambios en esta política",
          body: <p>Podemos actualizar esta política. La fecha de arriba indica la última versión; te sugerimos revisarla de vez en cuando.</p>,
        },
        {
          title: "Contacto",
          body: <p>Si tienes dudas sobre esta política o sobre tus datos, escríbenos por los canales de contacto del sitio.</p>,
        },
      ]}
    />
  );
}
