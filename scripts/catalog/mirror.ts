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

/** Tries up to 5 times, for dropped connections. */
async function retry<T>(action: () => PromiseLike<T>): Promise<T> {
	for (let attempt = 1; ; attempt++) {
		try {
			return await action();
		} catch (error) {
			if (attempt === 5) throw error;
			console.warn(`mirror: attempt ${attempt} failed, trying again`);
			await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
		}
	}
}

async function fetchPage(url: string): Promise<MirrorSet[]> {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`mirror answered ${response.status} for ${url}`);
	return ((await response.json()) as { beatmapsets?: MirrorSet[] }).beatmapsets ?? [];
}

async function* pages(sort: 'id' | 'ranked', order: 'asc' | 'desc', startPage = 1) {
	for (let number = startPage; ; number++) {
		const url = `https://mirror.nekoha.moe/api/search?status=${STATUSES}&sort=${sort}&order=${order}&page=${number}`;
		const sets = await retry(() => fetchPage(url));
		if (!sets.length) return;
		yield { number, sets };
	}
}

const date = (value: string | null) => (value ? new Date(value) : null);

/** Saves set details, not difficulties. */
async function saveSets(sets: MirrorSet[]) {
	await retry(() =>
		db
			.insert(catalogSets)
			.values(
				sets.map((set) => ({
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
			})
	);
}

/** Every set on the mirror. */
export async function ingestMirror(startPage = 1) {
	let total = 0;
	for await (const { number, sets } of pages('id', 'asc', startPage)) {
		await saveSets(sets);
		total += sets.length;
		console.log(`mirror: page ${number}, ${total} sets`);
	}
}

/** Sets ranked since the newest one in the database. */
export async function ingestNewSets() {
	const [{ newest }] = await db.select({ newest: max(catalogSets.rankedDate) }).from(catalogSets);
	if (!newest) throw new Error('The catalog is empty: run catalog:mirror first');
	console.log(`mirror: looking for sets ranked since ${newest.toISOString()}`);

	const found = new Map<number, MirrorSet>();
	for await (const { sets } of pages('ranked', 'desc')) {
		const fresh = sets.filter((set) => date(set.ranked_date)! >= newest);
		for (const set of fresh) found.set(set.id, set);
		if (fresh.length < sets.length) break;
	}

	// Saved oldest first, so a run that stops partway leaves no gap for the next one.
	const oldestFirst = [...found.values()].reverse();
	for (let i = 0; i < oldestFirst.length; i += 100) await saveSets(oldestFirst.slice(i, i + 100));
	console.log(`mirror: saved ${oldestFirst.length} sets`);
}
