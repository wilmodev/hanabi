This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Anikoto episode lookup

When a user opens `/ver/{anilistId}/{episode}`, the server finds the Anikoto `episode_embed_id` and plays
`megaplay.buzz/stream/s-2/{episode_embed_id}/{sub|dub}`. When none is found (or the database or Anikoto API
fails) it falls back to `megaplay.buzz/stream/mal/{idMal}/{episode}/{sub|dub}`, using the AniList `idMal`.

1. `animesdb.anime`: the row whose `ani_id` is the AniList id gives the Anikoto series `id`
   (when an AniList id has a regular row and an uncensored one, any title containing "uncensored" in any
   case, such as "(Uncensored)" or "[UNCENSORED]", the regular one wins; then the lowest id).
2. `GET https://anikotoapi.site/series/{id}`: the episode whose `number` matches gives `episode_embed_id`.

Results are cached for hours; failures are not cached.

The same lookup is exposed as an API:

```
GET /api/anikoto/{anilistId}/{episode}
200 {"anilistId":173693,"episode":12,"anikotoId":2,"episodeEmbedId":130043}
400 {"error":"anilistId y episode deben ser enteros positivos"}
404 {"error":"Episodio no encontrado en Anikoto"}
502 {"error":"No se pudo consultar animesdb o la API de Anikoto"}
```

Database connection (MySQL), all optional; defaults shown:

| Variable | Default |
| --- | --- |
| `DB_HOST` | `127.0.0.1` |
| `DB_PORT` | `3306` |
| `DB_USER` | `root` |
| `DB_PASSWORD` | empty |
| `DB_NAME` | `animesdb` |

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
