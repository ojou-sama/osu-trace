// Adds difficulties and owners, from the osu! API, to sets that have none.
import { API } from 'osu-api-v2-js';
import { notExists, eq } from 'drizzle-orm';
import { catalogBeatmaps, catalogOwners, catalogSets } from '#lib/server/db/schema.ts';
import { db } from '../db.ts';

// The osu! API allows 60 requests per minute.
const REQUEST_INTERVAL_MS = 1000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function lookupMissing() {
	const missing = await db
		.select({ id: catalogSets.id })
		.from(catalogSets)
		.where(
			notExists(
				db
					.select({ id: catalogBeatmaps.id })
					.from(catalogBeatmaps)
					.where(eq(catalogBeatmaps.setId, catalogSets.id))
			)
		);
	if (missing.length === 0) return console.log('lookup: nothing to do');

	const api = await API.createAsync(
		Number(process.env.OSU_CLIENT_ID),
		process.env.OSU_CLIENT_SECRET!
	);

	for (const { id } of missing) {
		const started = Date.now();
		try {
			await save(await api.getBeatmapset(id));
			console.log(`lookup: set ${id}`);
		} catch (error) {
			console.error(`lookup: set ${id} failed, the next run retries it:`, String(error));
		}
		await sleep(Math.max(0, REQUEST_INTERVAL_MS - (Date.now() - started)));
	}
}

async function save(set: Awaited<ReturnType<API['getBeatmapset']>>) {
	const names = new Map(set.related_users.map((user) => [user.id, user.username]));

	await db.transaction(async (tx) => {
		await tx
			.insert(catalogBeatmaps)
			.values(
				set.beatmaps.map((beatmap) => ({
					id: beatmap.id,
					setId: set.id,
					version: beatmap.version,
					mode: beatmap.mode_int,
					stars: beatmap.difficulty_rating
				}))
			)
			.onConflictDoNothing();

		// Without an owners list, the difficulty's user is the owner.
		const owners = set.beatmaps.flatMap((beatmap) =>
			(beatmap.owners?.length
				? beatmap.owners
				: [{ id: beatmap.user_id, username: names.get(beatmap.user_id) ?? '' }]
			).map((owner) => ({ beatmapId: beatmap.id, userId: owner.id, username: owner.username }))
		);
		await tx.insert(catalogOwners).values(owners).onConflictDoNothing();
	});
}
