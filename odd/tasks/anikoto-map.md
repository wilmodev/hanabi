# Anikoto map: drop MySQL, rebuild the AniList → Anikoto mapping every 6 hours
Replace the `animesdb` MySQL lookup with a mapping file built from the Anikoto API, stored in Vercel Blob,
regenerated every 6 hours by a GitHub Actions schedule calling a protected endpoint. Branch: `feat/hanabi-api`.

## Specs
- S1 Migration: Hanabi no longer queries MySQL. The only data it used was `SELECT id, title FROM anime WHERE ani_id = ?`
  (`src/lib/anikoto-server.ts`); the AniList → Anikoto lookup now reads the mapping file. The duplicate rule stays:
  for one `ani_id`, prefer the title without "uncensored" (any case), then the lowest `id` (`pickAnikotoId`).
- S2 Source (user: "De la API de Anikoto"): crawl `GET https://anikotoapi.site/recent-anime?page=N&per_page=100`
  (`pagination.total_pages`, `data[].id` number, `data[].ani_id` string, `data[].title`). Skip rows with empty or
  non-numeric `ani_id`. Respect the documented rate limit: 60 requests per IP per 120 s (429 on excess).
- S3 Rehydration (user: "quiero que hagas una funcion en el backend que para que rehidrate el archivo cada 6 horas"):
  a backend endpoint rebuilds the file. It never replaces a good file with a partial or failed crawl.
- S4 Hosting (user: "Vercel u otro serverless"): no writable disk, so the file lives in Vercel Blob; reads are cached
  and refreshed when a new file is written.
- S5 Trigger (user: "GitHub Actions (gratis)"): a scheduled GitHub Actions workflow calls the endpoint every 6 hours
  (`0 */6 * * *`), also runnable manually. The endpoint rejects calls without the shared secret.
- S6 Resilience: if Blob or the API is unavailable, Hanabi keeps working with the last good mapping (a seed file in
  the repo is the floor), and the `/mal/` megaplay fallback still applies when an anime is not in the map.

## Tasks
| ID | Specs | Route | Commit |
|---|---|---|---|
| T1 | S1, S2 | worker: pure crawler/map builder + tests | 8c5cee7 (implemented; verification pending) |
| T2 | S1, S4, S6 | worker: Blob storage, cached reader, seed file, drop MySQL/mysql2 | 2293ec7 (implemented; verification pending) |
| T3 | S3, S5, S6 | worker: protected rebuild endpoint (Risk item 2) | 1b53605 (implemented; verification pending) |
| T4 | S5 | worker: GitHub Actions workflow + README env docs (Risk item 5) | a33d567 (implemented; verification pending) |

## Log
- L1 (user, verbatim): "ok vamos a migrar pero quiero que hagas una funcion en el backend que para que rehidrate el archivo cada 6 horas"
- L2 Context: the user asked "hazme una lista de los campos de la tabla que se usan en hanabi"; answer: only
  `anime.ani_id` (filter), `anime.id` (Anikoto series id) and `anime.title` (duplicate tie-break) are used.
- L3 Decisions (user answers): source "De la API de Anikoto"; hosting "Vercel u otro serverless"; trigger
  "GitHub Actions (gratis)" (Vercel Hobby only allows daily crons).
- L4 Evidence (explorer, verified): `/recent-anime` total 11193, 112 pages at per_page=100; `/series/{id}` has
  `data.anime.ani_id`; no lookup-by-AniList endpoint; some `updated_at` values are in the future (not a safe cursor).
- L5 Worker result: seed 10,844 entries (112 pages, 236 s crawl); Blob is private (get with token); 422 on failed validation, 502 on failed crawl, 500 when CRON_SECRET unset; revalidateTag("anikoto-map", { expire: 0 }); maxDuration 300 needs a plan that allows it.
- L6 Verifier finding (S3): `/recent-anime` is sorted by `updated_at` desc and the crawl takes ~4 min; an anime updated
  mid-crawl moves to page 1 (already read) and shifts later items down, so the item crossing a page boundary was skipped
  yet the crawl still passed the 90% check and replaced the Blob (airing shows could drop out). Fix: `crawlAnikotoMap`
  dedupes rows by Anikoto series id and, after the main pass, re-reads pages from 1 while a page adds unseen ids
  (stops at the first page adding nothing, max 5 pages, same pacing/retry/timeout; a failed re-read fails the crawl).
  Cost: +1 request (~2.1 s) normally, +5 (~10.5 s) worst case, against the 300 s `maxDuration` (crawl ~236 s).
  Also reworded the stale "MySQL INT range" comment in `src/lib/anikoto.ts`.
- L7 (user, verbatim): "hazlo" — approving the offer to fix the native-review advisories in separate commits:
  R4-002 (route.ts:47-51: the 502 body returns the raw error message, and a Blob write failure is reported as "crawl failed")
  and R4-001 (workflow: ~236 s crawl vs 300 s maxDuration; a slow API run fails with no retry until the next 6-hour tick).
  Also the verifier advisory: the crawl has no internal deadline, so a slow crawl is killed (504) instead of returning a clean error.
