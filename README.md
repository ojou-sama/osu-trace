# osu-trace

## Phase 1: Database schema and migration

Schema is now defined in Drizzle with these tables:
- users
- games
- paths
- records
- daily_puzzles
- lobby_chat

The users table includes:
- is_admin (boolean)
- session_token (text) for single-session enforcement

### Run locally

1. Start Postgres:
	- `docker compose up -d`
2. Generate migration SQL from schema:
	- `npm run db:generate`
3. Apply migration to database:
	- `npm run db:push`

If you need a clean database reset:
- `docker compose down -v`
- `docker compose up -d`
- `npm run db:push`

## Phase 2: Environment variables

Required vars:
- OSU_CLIENT_ID
- OSU_CLIENT_SECRET
- SESSION_SECRET

Feature/config vars:
- SINGLE_SESSION (true/false, default true)
- CACHE_TTL_BEATMAPSET (seconds, default 604800)
- CACHE_TTL_LEADERBOARDS (seconds, default 3600)

OAuth var:
- OSU_OAUTH_REDIRECT_URI

### Local vs Railway

Local:
- Put values in `.env`

Railway:
- Set the same keys in Railway project environment variables
- Do not commit production secrets to the repository

## Current implementation notes

- Runtime env parsing lives in `src/lib/server/config.ts`
- Auth session signing uses `SESSION_SECRET` (with legacy fallback to `OSU_SESSION_SECRET`)
- OAuth login routes are implemented under `src/routes/auth/osu`