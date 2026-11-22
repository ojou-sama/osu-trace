# osu-trace — Build Order (v2, speed-first)

(Working name only. "Beatpath" is dropped; the app name is a placeholder until you pick one.)

Goal: a functional game ASAP. Solo, daily and multiplayer all ship; polish and stats do not.
Previous plan: `todo-old.md`.

## Decisions (change these before building, not during)

**Link graph** — what you can click, and what costs a move:
- Beatmapset page → its mapper (user page), plus artist / tag / source links, each opening a **search page**.
- User page → that user's beatmapsets.
- Search page → list of beatmapsets (one osu! API call, custom results page).
- Search is reachable only through those links. There is no free-text search box, otherwise you could
  search for the target by name and every par would be 2.
- Every click is one move. In-viewer "back" is also one move (golf rules). The URL never changes.

**Realtime**: Partykit + WebSockets, one party room per lobby.
- Solo and daily are also a room of 1 on the same engine, no special casing.
- The party server owns live game state (paths, move counts, chat, host).
- The party server verifies the user on connect (signed session token, same `SESSION_SECRET`).
- osu! API calls and the cache stay in SvelteKit. The party server asks a SvelteKit endpoint for page data
  and posts finished games back to SvelteKit to persist in Postgres.
- Needs a second process locally (`partykit dev`) and a separate Partykit deploy.

**One game at a time** (replaces single-session enforcement): signing in on several devices is fine.
Joining or starting a game while the user is already in one (solo, daily or lobby) returns an
"already in a game" error. The party server tracks `userId → active room`, and clears it on finish, leave,
or socket close after a short grace period.

**Styling**: wireframe only. Layout and spacing, plain default-looking elements, no colors/themes/animation.

**osu! rate limits**: stay at or under ~60 requests/min.
- All osu! calls go through one throttled queue (about 1 request/sec), behind the cache.
- Tests use mocked responses or saved fixtures. Live calls only for a few manual checks.

**osu! cache**: one Postgres table `osu_cache(key text pk, payload jsonb, fetched_at timestamptz)`.
- Read-through: fresh row → return; stale or missing → fetch, upsert, return.
- If the osu! API errors and a stale row exists, serve the stale row.
- One TTL constant (beatmapset / user / search = 1 day to 1 week). No per-type env vars.
- Survives Railway restarts, keeps rate-limit usage low, and needs no new infra.

**Cut for v1**: par/data dump, `/admin` route, records + badges, profile stats, timer modes,
tiebreakers, extended mode, single-session enforcement, openspec.
Daily puzzles are inserted with a seed script instead of an admin UI.
Tables for the cut features (`records`, `session_token`, `is_admin`) stay in the schema, unused.
Lobby chat is back in, now that WebSockets are in.

## 1. Housekeeping (done or nearly done)
- [x] Schema + initial migration (`drizzle/0000`), env parsing in `src/lib/server/config.ts`
- [ ] Pull `origin/main` (removes openspec), commit the placeholder state
- [ ] Add `osu_cache` table, generate migration
- [ ] Settle on `db:generate` + `db:migrate` (committed migrations) for prod, `db:push` for local dev only
- [ ] Remove `osu-api-v2-js` if the hand-rolled `osuApiFetch` covers everything

## 2. osu! API layer
- [ ] Throttled request queue (~1 req/sec) in front of `osuApiFetch`
- [ ] `getBeatmapset(id)`, `getUser(id)`, `searchBeatmapsets(query)` through the cache
- [ ] Normalize to a small internal shape (the "page" the viewer renders plus its outgoing links)
- [ ] `GET /api/osu/user/[id]`, `GET /api/osu/search`  (beatmapset route already exists)
- [ ] Random-map picker for solo (random beatmapset ID, retry on 404)

## 3. Game engine (server, transport-agnostic)
- [ ] `GameSession`: start/end maps, per-player path + move count, current page, finished state
- [ ] Server-side validation: a move is legal only if the target is a link on the player's current page
- [ ] Persist `games` + `paths` on finish
- [ ] "Already in a game" check on join/start
- [ ] Unit tests for move validation and finish detection

## 4. Viewer
- [ ] Beatmapset page (a minimal version of the osu! page, no full stats):
  - map background (cover image), artist and title (both link to a search), mapper name + avatar (links to user)
  - simple metadata: date submitted, date ranked, status; tags and source (each links to a search)
- [ ] User page: avatar, username, small basics (country, join date), list of their beatmapsets (each links on)
- [ ] Search results page: a search bar that is shown but grayed out and not selectable (shows the current query),
  then a list of beatmapsets (cover, artist, title, mapper), each links to its beatmapset page
- [ ] Check which fields the osu! API returns for each (cover URLs, avatar, dates); if the mapper avatar isn't
  on the beatmapset response, fetch it with one cached user call
- [ ] Clicks call the move endpoint; the server returns the next page; URL stays put
- [ ] HUD: start → end target, move count, back button, give-up

## 5. Solo
- [ ] `/solo`: pick random or choose start/end, play, end screen (moves + path taken)

## 6. Daily
- [ ] Seed script: insert a `daily_puzzles` row for a date from two beatmapset IDs
- [ ] `/daily`: today's puzzle, login required, one attempt per user per day, result stored
- [ ] Shareable result text (move count, no path spoiler)
## 7. Multiplayer (`/tutti`)
- [ ] Create lobby: fixed or random start/end, public or private
- [ ] Public lobby list on `/tutti`, join private by ID on `/tutti/[id]`
- [ ] Partykit room: roster, game start, live move counts for all players
- [ ] In-lobby and in-game chat (persist to `lobby_chat` on game end)
- [ ] Join mid-round (play from the start), host force start, host transfer (manual and on leave)
- [ ] End screen: standings, paths revealed, then back to lobby
- [ ] Lobby loop: lobby → game → end screen → lobby

## 8. Test
- [ ] Reset DB: `docker compose down -v && docker compose up -d`, then migrate
- [ ] Multiplayer with several tabs and browser profiles (same account in two tabs should hit "already in a game")
- [ ] Daily date boundary and one-attempt enforcement

## 9. Deploy
- [ ] Railway project + Postgres, env vars (`DATABASE_URL`, osu! creds, `SESSION_SECRET`, redirect URI)
- [ ] Deploy the Partykit server; give SvelteKit its URL and the party its SvelteKit URL
- [ ] Run migrations on deploy
- [ ] Smoke test solo, daily, multiplayer in production

## Later
Par from data dump, records + badges, profiles, game leaderboards (with profile stats), timer modes,
tiebreakers, admin UI, real styling.
Undecided: osu! score leaderboards on the beatmapset page (see notes; not in v1).
