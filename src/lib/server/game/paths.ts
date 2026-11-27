import { and, eq, inArray, sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { paths, users } from '#lib/server/db/schema.ts';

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
