// Names for the pages of a saved path.
import { inArray } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { catalogSets } from '#lib/server/db/schema.ts';
import { parseKey, searchLabel, type PageKey } from '#lib/shared/pages.ts';
import type { PathStep } from '#lib/shared/protocol.ts';
import { getMapperName } from './pages';

/** Returns a function naming any of the given keys. Unknown pages are "?". */
export async function describeKeys(keys: PageKey[]): Promise<(key: PageKey) => PathStep> {
	const parsed = [...new Set(keys)].map(parseKey);
	const setIds = parsed.flatMap((page) => (page?.type === 'beatmapset' ? [page.id] : []));
	const userIds = parsed.flatMap((page) => (page?.type === 'user' ? [page.id] : []));

	const sets = setIds.length
		? await db.select().from(catalogSets).where(inArray(catalogSets.id, setIds))
		: [];
	const setById = new Map(sets.map((set) => [set.id, set]));
	const names = new Map(
		await Promise.all(userIds.map(async (id) => [id, await getMapperName(id)] as const))
	);

	return (key) => {
		const page = parseKey(key);
		if (page?.type === 'search') return { key, label: searchLabel(page), mapper: null };
		if (page?.type === 'user') return { key, label: names.get(page.id) || '?', mapper: null };

		const set = page && setById.get(page.id);
		if (!set) return { key, label: '?', mapper: null };
		return { key, label: `${set.artist} - ${set.title}`, mapper: set.creator };
	};
}
