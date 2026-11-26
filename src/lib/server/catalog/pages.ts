import { and, desc, eq, exists, ne, sql, type SQL } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { catalogBeatmaps, catalogOwners, catalogSets } from '#lib/server/db/schema.ts';
import { userKey, type PageView, type ParsedKey, type UserView } from '#lib/shared/pages.ts';
import { getSearch } from './search';
import { avatarUrl, cardColumns, toBeatmapsetView, toCard } from './views';

const newestFirst = [desc(catalogSets.rankedDate), desc(catalogSets.id)];

/** Returns null when the page does not exist. */
export async function getPageView(key: ParsedKey): Promise<PageView | null> {
	if (key.type === 'beatmapset') return getBeatmapset(key.id);
	if (key.type === 'user') return getUser(key.id);
	return getSearch(key.field, key.query);
}

async function getBeatmapset(id: number) {
	const [set] = await db.select().from(catalogSets).where(eq(catalogSets.id, id));
	if (!set) return null;

	const difficulties = await db
		.select({
			id: catalogBeatmaps.id,
			version: catalogBeatmaps.version,
			stars: catalogBeatmaps.stars,
			ownerId: catalogOwners.userId,
			ownerName: catalogOwners.username
		})
		.from(catalogBeatmaps)
		.leftJoin(catalogOwners, eq(catalogOwners.beatmapId, catalogBeatmaps.id))
		.where(eq(catalogBeatmaps.setId, id));

	return toBeatmapsetView(set, difficulties);
}

/** A mapper's name, or null if they are not in the catalog. */
export async function getMapperName(id: number): Promise<string | null> {
	const [owner] = await db
		.select({ name: catalogOwners.username })
		.from(catalogOwners)
		.where(eq(catalogOwners.userId, id))
		.limit(1);
	if (owner?.name) return owner.name;

	const [host] = await db
		.select({ name: catalogSets.creator })
		.from(catalogSets)
		.where(eq(catalogSets.creatorId, id))
		.limit(1);
	return host?.name ?? owner?.name ?? null;
}

async function getUser(id: number): Promise<UserView | null> {
	const name = await getMapperName(id);
	if (name === null) return null;

	const hosted = (status: SQL) =>
		db
			.select(cardColumns)
			.from(catalogSets)
			.where(and(eq(catalogSets.creatorId, id), status))
			.orderBy(...newestFirst);
	const guest = db
		.select(cardColumns)
		.from(catalogSets)
		.where(
			and(
				ne(catalogSets.creatorId, id),
				exists(
					db
						.select({ one: sql`1` })
						.from(catalogBeatmaps)
						.innerJoin(catalogOwners, eq(catalogOwners.beatmapId, catalogBeatmaps.id))
						.where(and(eq(catalogBeatmaps.setId, catalogSets.id), eq(catalogOwners.userId, id)))
				)
			)
		)
		.orderBy(...newestFirst);

	const [ranked, loved, guests] = await Promise.all([
		hosted(ne(catalogSets.status, 'loved')),
		hosted(eq(catalogSets.status, 'loved')),
		guest
	]);
	const sections = [
		{ title: 'Ranked', beatmapsets: ranked.map(toCard) },
		{ title: 'Loved', beatmapsets: loved.map(toCard) },
		{ title: 'Guest difficulties', beatmapsets: guests.map(toCard) }
	];

	return {
		type: 'user',
		key: userKey(id),
		id,
		username: name || '?',
		avatarUrl: avatarUrl(id),
		sections: sections.filter((section) => section.beatmapsets.length > 0)
	};
}
