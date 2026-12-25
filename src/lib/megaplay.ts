const BASE = "https://megaplay.buzz";

export type Lang = "sub" | "dub";

export type SourceProvider = "megaplay_s2" | "megaplay_mal";

export type Candidate = {
  provider: SourceProvider;
  lang: Lang;
  url: string;
};

export function parseLang(value?: string | string[]): Lang {
  const v = Array.isArray(value) ? value[0] : value;
  return v === "dub" ? "dub" : "sub";
}

/**
 * Cadena de fuentes por prioridad. `s-2` cubre el catálogo entero porque usa
 * el episode_embed_id de Anikoto, un espacio de ids propio y NO el de AniList.
 * `/mal/` solo entra como respaldo: el mapping de AniList está incompleto.
 */
export function megaplayCandidates({
  episode,
  lang,
  embedId,
  malId,
}: {
  episode: number;
  lang: Lang;
  embedId?: number | null;
  malId?: number | null;
}): Candidate[] {
  const out: Candidate[] = [];

  if (embedId != null) {
    out.push({
      provider: "megaplay_s2",
      lang,
      url: `${BASE}/stream/s-2/${embedId}/${lang}`,
    });
  }

  if (malId != null) {
    out.push({
      provider: "megaplay_mal",
      lang,
      url: `${BASE}/stream/mal/${malId}/${episode}/${lang}`,
    });
  }

  return out;
}

/** Primera candidata, la que se monta por defecto. */
export function megaplayPrimaryUrl(args: Parameters<typeof megaplayCandidates>[0]) {
  return megaplayCandidates(args)[0]?.url ?? null;
}