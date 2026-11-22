# Beatpath — Build Order

## 1. DB Schema + Drizzle
- Run `docker-compose up -d` to start local Postgres
- Define tables: users, games, paths, records, daily_puzzles, lobby_chat
- Add `is_admin` boolean to users table
- Add `session_token` to users for single-session enforcement (invalidate old token on new login)
- Run initial migration

## 2. Environment Variables
- `OSU_CLIENT_ID`, `OSU_CLIENT_SECRET`
- `SESSION_SECRET`
- `SINGLE_SESSION=true/false`
- `CACHE_TTL_BEATMAPSET` (default: 604800 / 1 week)
- `CACHE_TTL_LEADERBOARDS` (default: 3600 / 1 hour)
- Local `.env` vs production env on Railway

## 3. osu! API Layer + Caching
- Set up server-side bearer token exchange (client credentials flow)
- Build API wrapper functions for: beatmapset, user, search
- Cache responses in Postgres with `cached_at` timestamp
- TTLs driven by env variables

## 4. Singleplayer
- One unified WebSocket game engine — solo is a lobby of 1, no special casing
- Game session creation (pick random or choose start/end maps)
- Game viewer component (renders beatmapset/user/search as subcomponents, URL does not change)
- Click tracking + path recording, validated server-side via WebSocket
- Par computation (shortest path from data dump)
- End screen (your score vs par, path taken)

## 5. Daily Mode
- Reuses same WebSocket game engine, lobby of 1
- Build `/admin` route, gated behind `is_admin`
- Admin selects start/end beatmapsets by ID, assigns to a date
- Daily game pulls today's puzzle from DB
- One attempt per user per day, result stored
- Shareable result (golf score, no path spoiler)

## 6. Multiplayer (Partykit)
- Lobby creation with full settings: start/end or random, timer mode, tiebreaker, public/private, extended mode
- Public lobby browser on /tutti
- Join by ID (private) or from browser (public)
- Players can join mid-round and play from the start
- Shared game state via WebSockets — live move counts visible to all players
- In-game chat, visible by default
- Host force start
- Host transfer (manual or auto on host leave)
- End screen: standings, paths revealed, chat continues
- Lobby loop: lobby → game → end screen → lobby

## 7. User Profile + Stats
- `/profile/[id]` page
- Track: games played, average score vs par, best games, records held
- Records: first ever path between two maps, shortest path record
- "This connection has never been used" badge

## 8. Testing
- Reset local DB: `docker-compose down -v && docker-compose up -d`
- Test multiplayer with multiple tabs (same account, different lobby states)
- Single-session enforcement: verify old session invalidated on new login
- Test daily mode date logic, one-attempt enforcement
- Test admin gating

## 9. Railway Setup
- Create Railway project, provision Postgres
- Migrate schema to production DB
- Set environment variables
- Connect repo

## 10. Deploy + Verify
- Push to main, verify Railway deploy
- Smoke test all routes and game modes
- Verify caching behavior in production
- Set your account as admin in production DB