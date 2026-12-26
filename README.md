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

## Ads (Adsterra)

Ads (Social Bar, Native Banner and 728×90 / 320×50 banners) render only in production builds. The units live in
`src/lib/ads.ts`. To turn them off in a production build, set `NEXT_PUBLIC_ADS=off` **at build time** (it is
inlined by Next.js, so changing it needs a rebuild). Any other value, or leaving it unset, keeps ads on in production.

## SEO and site URL

Canonical links, Open Graph / Twitter images, `robots.txt` and `sitemap.xml` use absolute URLs built by
`siteUrl()` in `src/lib/seo.ts`. The origin is, in order:

1. `NEXT_PUBLIC_SITE_URL` (for example `https://hanabi.example`). **Set this when you attach a custom domain**; it
   is read at build time, so redeploy after changing it.
2. `https://${VERCEL_PROJECT_PRODUCTION_URL}`, which Vercel provides at build and run time (today
   `https://hanabi-lime.vercel.app`).
3. `http://localhost:3000`.

A trailing slash is stripped. `/buscar` and `/mi-lista` are `noindex` and disallowed in `robots.txt`; the sitemap lists the
static pages plus up to 500 `/anime/{id}` URLs taken from the cached home, catalog and popular queries (refreshed hourly).

## Anikoto episode lookup

When a user opens `/ver/{anilistId}/{episode}`, the server finds the Anikoto `episode_embed_id` and plays
`megaplay.buzz/stream/s-2/{episode_embed_id}/{sub|dub}`. When none is found (or the Anikoto API
fails) it falls back to `megaplay.buzz/stream/mal/{idMal}/{episode}/{sub|dub}`, using the AniList `idMal`.

1. The AniList → Anikoto map (`{ "<anilistId>": <anikotoSeriesId> }`) gives the Anikoto series `id`
   (when an AniList id has a regular entry and an uncensored one, any title containing "uncensored" in any
   case, such as "(Uncensored)" or "[UNCENSORED]", the regular one wins; then the lowest id).
2. `GET https://anikotoapi.site/series/{id}`: the episode whose `number` matches gives `episode_embed_id`.

Results are cached for hours; failures are not cached.

The same lookup is exposed as an API:

```
GET /api/anikoto/{anilistId}/{episode}
200 {"anilistId":173693,"episode":12,"anikotoId":2,"episodeEmbedId":130043}
400 {"error":"anilistId y episode deben ser enteros positivos"}
404 {"error":"Episodio no encontrado en Anikoto"}
502 {"error":"No se pudo consultar la API de Anikoto"}
```

MySQL is no longer needed: the `DB_*` variables and the `animesdb` database are gone.

### The Anikoto map

The map is built by crawling `GET https://anikotoapi.site/recent-anime?page=N&per_page=100` (rate limit: 60
requests per 120 s per IP, so a full crawl takes about 4 minutes).

- **Storage**: one private Vercel Blob, `anikoto/map.json`, overwritten on each successful rebuild. Reads are
  cached for hours and refreshed right after a rebuild.
- **Seed**: `data/anikoto-map.json` is committed and used when Blob is not configured (local dev) or fails.
  Regenerate it with `npm run anikoto:map` (about 4 minutes).
- **Rebuild**: `GET` or `POST /api/cron/anikoto-map` with `Authorization: Bearer <CRON_SECRET>` crawls the API,
  validates the result (at least 90% of `pagination.total` collected and at least 5000 entries), writes the
  Blob and invalidates the cache. A failed or partial crawl never replaces the stored map. Responses: `200`
  `{ ok, entries, pages, durationMs }`; failures are `{ ok: false, error }` with fixed codes and never carry
  raw upstream text (details go to the server log): `401` `unauthorized`, `500` `misconfigured` (`CRON_SECRET`
  unset), `422` `validation_failed` (+ `entries`, `required`), `502` `crawl_failed` (+ `page` when known), `503`
  `write_failed` (Blob), `504` `deadline_exceeded` (the crawl stops at 270 s to leave room for the write). It
  needs `maxDuration = 300`, so the Vercel plan must allow 300 s functions.
- **Schedule**: `.github/workflows/anikoto-map.yml` calls the endpoint every 6 hours (`0 */6 * * *`). It retries
  once after 120 s (the API rate-limit window) only on transient outcomes (`502`, `503`, `504`, curl timeout or
  connection error); `401`, `422` and `500` fail immediately. The job fails if the final attempt fails.
  To run it manually: GitHub → Actions → "Rebuild Anikoto map" → "Run workflow", or
  `curl --fail-with-body -sS --max-time 330 -H "Authorization: Bearer $CRON_SECRET" "$HANABI_URL/api/cron/anikoto-map"`.

| Variable | Where | Purpose |
| --- | --- | --- |
| `CRON_SECRET` | Vercel env **and** GitHub secret | Shared secret for the rebuild endpoint |
| `BLOB_READ_WRITE_TOKEN` | Vercel env (created by connecting a **private** Vercel Blob store) | Read/write the map. Unset: the seed is used |
| `HANABI_URL` | GitHub variable (or secret), e.g. `https://hanabi.example.com` | Base URL the workflow calls |

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
