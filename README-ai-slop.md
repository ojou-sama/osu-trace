# osu-trace

A Wikipedia-race style game on osu! beatmapsets. 

## Run locally

1. `cp .env.example .env` and fill in the osu! client id/secret and two random secrets (`SESSION_SECRET`, `GAME_SECRET`).
2. Start Postgres: `docker compose up -d` (Postgres on port 5433)
3. Create tables: `npm run db:migrate`
4. Fill the beatmap catalog (see [Catalog](#catalog)): `npm run catalog:load -- <path to difficulties_with_owners.db>`, then `npm run catalog:mirror`
5. Add today's daily puzzle: `npm run db:seed-daily -- 2026-01-31 <startBeatmapsetId> <endBeatmapsetId>`
6. Run both servers (two terminals): `npm run dev` and `npm run game:dev`

Open http://localhost:5173. Other commands: `npm test`, `npm run check`, `npm run db:generate` after editing the schema.

## Deploy

Everything runs in one Railway project: the app, the game server, Postgres and a daily sync. Railway's free trial is
$5 of credit for 30 days, so the first month costs nothing. After that, plan on Hobby ($5/month). The trial limits a
volume to 500 MB.

### 1. App and database

1. Push the repo to GitHub.
2. New project > **Deploy from GitHub repo**, then **+ New > Database > PostgreSQL**.
3. App service > **Settings > Networking > Generate Domain**.

### 2. Game server

1. **+ New > GitHub Repo**, the same repo.
2. **Settings**: custom build command `echo "no build"`, custom start command `npm run game:start`.
3. **Settings > Networking > Generate Domain**.

### 3. Variables

All of the app's variables must be set or its build fails.

| App variable             | Value                                    |
| ------------------------ | ---------------------------------------- |
| `DATABASE_URL`           | `${{Postgres.DATABASE_URL}}`             |
| `OSU_CLIENT_ID`          | from your osu! OAuth application         |
| `OSU_CLIENT_SECRET`      | from your osu! OAuth application         |
| `OSU_OAUTH_REDIRECT_URI` | `https://<app-domain>/auth/osu/callback` |
| `SESSION_SECRET`         | a long random string                     |
| `GAME_SECRET`            | another long random string               |
| `GAME_URL`               | `https://<game-server-domain>`           |

| Game server variable | Value                  |
| -------------------- | ---------------------- |
| `SESSION_SECRET`     | same as the app        |
| `GAME_SECRET`        | same as the app        |
| `APP_URL`            | `https://<app-domain>` |

Add the same redirect URL to your OAuth application on osu.ppy.sh (Account settings > OAuth).

Keep the game server at one instance: rooms live in its memory. Restarting or redeploying it ends games in progress.

### 4. Fill the database

From your machine (PowerShell), using `DATABASE_PUBLIC_URL` from the Postgres service:

```powershell
$env:DATABASE_URL = "<DATABASE_PUBLIC_URL>"
npm run db:migrate
npm run catalog:load -- <path to difficulties_with_owners.db>
npm run catalog:mirror
npm run db:seed-daily -- <YYYY-MM-DD> <startBeatmapsetId> <endBeatmapsetId>
Remove-Item Env:DATABASE_URL
```

### 5. Daily catalog sync

Add one more service from the same repo with the app's variables. Set the start command to
`node scripts/catalog/sync.ts` and the cron schedule to `0 6 * * *` (UTC). It needs no domain.

## How it fits together

- **SvelteKit** serves pages from the catalog tables in Postgres, handles osu! login, and saves finished games.
  It never calls the osu! API while you play.
- **Game server** (`game-server/`) owns live game state per room: paths, move counts, chat, host. It checks every move
  against the links on the player's current page. It calls SvelteKit's `/api/internal/*` (guarded by `GAME_SECRET`)
  for page data and to save results.
- Rooms: `daily-<userId>` holds one player, `lobby-*` holds many. A user can only be in one room at a time. Leaving a
  page frees you immediately; a closed tab can come back for 15 seconds before it counts as leaving.
- Shared rules and types live in `src/lib/shared/` and are used by both servers and the browser.

## Catalog

Every ranked, approved and loved beatmapset lives in the `catalog` Postgres schema (`sets`, `beatmaps`, `owners`), so
gameplay never touches the osu! API or its rate limit.

- Artist, title, source and tag links match that field exactly, ignoring case. Most favourited first.
- A word search matches artist, title, mapper and tags. Sets with more of the words come first, then matches
  outside tags, then favourites. Favourite counts come from `catalog:mirror`.

It is filled from three sources, by scripts in `scripts/catalog/` (they run with Node's built-in TypeScript support):

| Command                             | Source                                                                     | What it does                                                                                                                                                              |
| ----------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run catalog:load -- <file.db>` | the owners backfill (`difficulties_with_owners.db`, kept outside the repo) | One-time. Loads sets, difficulties and every difficulty's owners. About a minute. Safe to rerun.                                                                          |
| `npm run catalog:mirror`            | [nekoha mirror](https://mirror.nekoha.moe)                                 | One-time, about 15 minutes (~620 calls, 100 sets each). Adds tags, source and favourite counts, and refreshes titles. It also lists DMCA'd sets, which osu! search hides. |
| `npm run catalog:sync`              | mirror + official osu! API                                                 | The daily job. Adds sets ranked since the newest one we have, then looks up their difficulties and owners from the official API at 1 request/sec.                         |

`CATALOG_STATUSES` (env, default `ranked,approved,loved`) picks which statuses to keep; add `qualified` to include them.
Sets already in the catalog are not re-checked, so later changes to an old set (a new difficulty, a status change) are not picked up.

## Project layout

```
game-server/              WebSocket server (one process, all rooms)
  main.ts                 HTTP + WebSocket entry point
  room.ts, rooms.ts       one game; the list of games and who is in which
  messages.ts             what each client message does
  app-client.ts           calls to SvelteKit
  game/                   presence, lobby, rounds, chat, settings, what players are sent
src/lib/
  shared/                 rules and types used by the game server, SvelteKit and the browser
  server/                 auth/ catalog/ db/ game/ (SvelteKit only)
  components/             layout/ game/ (room, lobby, round, results, chat) pages/ (beatmapset, user, search)
  game/                   the browser's connection to a room
src/routes/               daily, games (lobbies), profile, auth, api/ (game token; internal/ for the game server)
scripts/                  seed-daily.ts and catalog/ (load, mirror, daily sync)
drizzle/                  database migration, generated from src/lib/server/db/schema.ts
```

While in development there is a single migration. After a schema change, delete `drizzle/`, run
`npx drizzle-kit generate --name init`, then reset the local database (`docker compose down -v`,
`docker compose up -d`, `npm run db:migrate`). Once there is data to keep, add migrations with
`npm run db:generate` instead.

## Environment

See `.env.example`. All variables are declared in `src/env.ts`. The game server (`game-server/config.ts`) reads the same
`.env` in dev.
