import { and, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import { describeKeys } from '#lib/server/catalog/describe.ts';
import { db } from '#lib/server/db/index.ts';
import { games, paths, users } from '#lib/server/db/schema.ts';
import { beatmapsetKey, type PageKey } from '#lib/shared/pages.ts';

const MAX_LISTED = 50;

/** A player's favorite paths, newest favorite first. */
export async function listFavorites(osuId: number) {
	const rows = await db
		.select({
			id: paths.id,
			mode: games.mode,
			startId: games.startBeatmapsetId,
			endId: games.endBeatmapsetId,
			moves: paths.moveCount,
			durationMs: paths.durationMs,
			finished: paths.isValid,
			data: paths.pathData,
			playedAt: paths.createdAt
		})
		.from(paths)
		.innerJoin(users, eq(users.id, paths.userId))
		.innerJoin(games, eq(games.id, paths.gameId))
		.where(and(eq(users.osuId, osuId), isNotNull(paths.favoritedAt)))
		.orderBy(desc(paths.favoritedAt))
		.limit(MAX_LISTED);

	const describe = await describeKeys(
		rows.flatMap((row) => [
			beatmapsetKey(row.startId),
			beatmapsetKey(row.endId),
			...(row.data as PageKey[])
		])
	);

	return rows.map(({ data, startId, endId, playedAt, ...row }) => ({
		...row,
		date: playedAt.toISOString().slice(0, 10),
		start: describe(beatmapsetKey(startId)),
		end: describe(beatmapsetKey(endId)),
		steps: (data as PageKey[]).map(describe)
	}));
}

export type FavoritePath = Awaited<ReturnType<typeof listFavorites>>[number];

/** The path, only if it belongs to this player. */
const ownPath = (pathId: number, osuId: number) =>
	and(
		eq(paths.id, pathId),
		inArray(paths.userId, db.select({ id: users.id }).from(users).where(eq(users.osuId, osuId)))
	);

/** Null if the player has no such path. */
export async function isFavorite(pathId: number, osuId: number): Promise<boolean | null> {
	const [path] = await db
		.select({ favoritedAt: paths.favoritedAt })
		.from(paths)
		.where(ownPath(pathId, osuId));
	return path ? path.favoritedAt !== null : null;
}

/** False if the player has no such path. */
export async function setFavorite(
	pathId: number,
	osuId: number,
	favorite: boolean
): Promise<boolean> {
	const changed = await db
		.update(paths)
		.set({ favoritedAt: favorite ? sql`coalesce(${paths.favoritedAt}, now())` : null })
		.where(ownPath(pathId, osuId))
		.returning({ id: paths.id });
	return changed.length > 0;
}
