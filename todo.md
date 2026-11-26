# osu-trace — Build Order (v2, speed-first)

Working name only.

## Decisions

**Link graph** (every click = 1 move, including in-viewer "back"; the URL never changes):

- Beatmapset: artist, title, source, tags → search page. Mapper and every owner of every difficulty (guest and collab) → user page.
- User: their ranked + guest beatmapsets. Search: result beatmapsets.
- Beatmapset words (artist, title, mapper, tags): right-click to add to the search bar.
- Search is reachable only through links, or built from words on the current page, so you can't search for the target by name.

**Realtime**: our own WebSocket server (`game-server/`), one room per game. Daily is a room of 1 (same engine); solo is a private lobby. The game server owns live state
and validates moves; SvelteKit owns the catalog reads, login and Postgres.

**One game at a time** (instead of single-session enforcement): starting/joining a game while already in one
returns "already in a game".

**Beatmap data**: a Postgres catalog (see README), never the osu! API while playing.

**Styling**: wireframe only.

**Cut for v1**: par/data dump, `/admin`, records + badges, profile stats and leaderboards, countdown/time-limit modes, tiebreakers,
extended mode, osu! score leaderboards on the beatmapset page, single-session enforcement.
Daily puzzles come from `npm run db:seed-daily`.

## Done

- [x] Schema + migration
- [x] SvelteKit 3 + adapter-node, env vars in `src/env.ts`, `#lib` subpath imports, `redirect()`/`error()` without `throw`
- [x] Game rules (`src/lib/shared/engine.ts`) with unit tests
- [x] Game server: rooms, moves, chat, host/transfer, mid-round join, directory of public lobbies, one-game rule
- [x] Viewer (beatmapset / user / search, collab owners, search "Load more"), browser-style back (history kept on the client and server, search "Load more" results kept per page), daily (your result is recorded only when you finish or give up, then no replay; leaving early discards the round; share text), `/games` list + lobby
- [x] Lobby settings: ranking by fewest clicks or fastest time, random maps filtered by osu! mode (Standard default)
- [x] Game results saved (`games`, `paths`, `lobby_chat`, `daily_attempts`)
- [x] Exact artist / title / source / tag links and a search built from right-clicked words
- [x] Beatmap catalog (`catalog` schema): loaded from the owners backfill, tags/source from the nekoha mirror, new sets via a daily sync. The game reads only from it
- [x] Tested end to end against a real Postgres

## Next

- [ ] Deploy to Railway: app, game server, Postgres, daily sync (see README)
- [ ] Production smoke test: daily, multiplayer with two browsers
- [ ] Profile page, daily/game leaderboards, records
- [ ] Catalog: create the production Postgres, run `db:migrate`, `catalog:load`, `catalog:mirror` against it, add the daily `catalog:sync` cron (see README)
- [ ] Long-press to pick a word on iOS (right-click and Android long-press work)
- [ ] Par from a data dump
- [ ] Timer modes, tiebreakers, admin UI, real styling
