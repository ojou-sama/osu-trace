// Deletes old lobby games, chat and paths. Daily games and favorite paths are kept.
import { and, eq, inArray, isNull, lt, notExists, sql } from 'drizzle-orm';
import { games, lobbyChat, paths } from '#lib/server/db/schema.ts';
import { RETENTION_DAYS } from '#lib/shared/retention.ts';
import { db } from './db.ts';

export async function deleteOldGames() {
	const cutoff = sql`now() - make_interval(days => ${RETENTION_DAYS})`;
	const oldLobbyGame = and(eq(games.mode, 'lobby'), lt(games.createdAt, cutoff));
	const oldLobbyGameIds = db.select({ id: games.id }).from(games).where(oldLobbyGame);

	await db.delete(lobbyChat).where(lt(lobbyChat.createdAt, cutoff));
	await db
		.delete(paths)
		.where(and(isNull(paths.favoritedAt), inArray(paths.gameId, oldLobbyGameIds)));
	// A game with a favorite path stays, since deleting it would delete the path.
	const hasPaths = db.select({ id: paths.id }).from(paths).where(eq(paths.gameId, games.id));
	const deleted = await db
		.delete(games)
		.where(and(oldLobbyGame, notExists(hasPaths)))
		.returning({ id: games.id });

	console.log(`cleanup: deleted ${deleted.length} old games`);
}
