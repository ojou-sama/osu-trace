// Beatmapsets from the nekoha mirror, 100 per call.
import { max, sql } from 'drizzle-orm';
import { catalogSets } from '#lib/server/db/schema.ts';
import { db } from '../db.ts';

const STATUSES = process.env.CATALOG_STATUSES ?? 'ranked,approved,loved';

type MirrorSet = {
	id: number;
	status: string;
	ranked_date: string | null;
	submitted_date: string | null;
	artist: string;
	title: string;
	source: string;
	tags: string;
	creator: string;
	user_id: number;
	favourite_count: number;
};

async function* pages(sort: 'id' | 'ranked', order: 'asc' | 'desc'): AsyncGenerator<MirrorSet[]> {
	for (let page = 1; ; page++) {
		const url = `https://mirror.nekoha.moe/api/search?status=${STATUSES}&sort=${sort}&order=${order}&page=${page}`;
		const response = await fetch(url);
		if (!response.ok) throw new Error(`mirror answered ${response.status} on page ${page}`);
		const body = (await response.json()) as { beatmapsets?: MirrorSet[] };
		if (!body.beatmapsets?.length) return;
		yield body.beatmapsets;
	}
}

const date = (value: string | null) => (value ? new Date(value) : null);

/** Saves set details, not difficulties. With `onlyNew`, only sets ranked after our newest one. */
export async function ingestMirror(onlyNew = false) {
	const [{ newest }] = await db.select({ newest: max(catalogSets.rankedDate) }).from(catalogSets);
	let total = 0;

	for await (const page of onlyNew ? pages('ranked', 'desc') : pages('id', 'asc')) {
		const fresh = onlyNew && newest ? page.filter((set) => date(set.ranked_date)! > newest) : page;
		if (fresh.length) {
			await db
				.insert(catalogSets)
				.values(
					fresh.map((set) => ({
						id: set.id,
						status: set.status,
						rankedDate: date(set.ranked_date),
						submittedDate: date(set.submitted_date),
						artist: set.artist,
						title: set.title,
						source: set.source || null,
						tags: set.tags || null,
						creator: set.creator,
						creatorId: set.user_id,
						favouriteCount: set.favourite_count
					}))
				)
				.onConflictDoUpdate({
					target: catalogSets.id,
					set: {
						status: sql`excluded.status`,
						rankedDate: sql`excluded.ranked_date`,
						artist: sql`excluded.artist`,
						title: sql`excluded.title`,
						source: sql`excluded.source`,
						tags: sql`excluded.tags`,
						favouriteCount: sql`excluded.favourite_count`
					}
				});
		}
		total += fresh.length;
		console.log(`mirror: ${total} sets`);
		if (fresh.length < page.length) break;
	}
}
