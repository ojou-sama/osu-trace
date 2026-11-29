// Setting upcoming dailies from the admin page.
import { error } from '@sveltejs/kit';
import { and, asc, eq, exists, gte, inArray, not, or, sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import {
	catalogSets,
	dailyAttempts,
	dailyPuzzles,
	dailyRuns,
	users
} from '#lib/server/db/schema.ts';
import type { AdminDaily, DailyInput } from '#lib/shared/daily.ts';
import { todayUtc } from './daily.ts';

/** Whether anyone has started a puzzle. Its maps can then no longer change. */
const played = or(
	exists(
		db
			.select({ one: sql`1` })
			.from(dailyAttempts)
			.where(eq(dailyAttempts.dailyPuzzleId, dailyPuzzles.id))
	),
	exists(
		db
			.select({ one: sql`1` })
			.from(dailyRuns)
			.where(eq(dailyRuns.dailyPuzzleId, dailyPuzzles.id))
	)
)!;

/** "Artist - Title (mapper)" for each of the sets that exist. */
export async function setNames(ids: number[]): Promise<Map<number, string>> {
	if (ids.length === 0) return new Map();
	const sets = await db
		.select({
			id: catalogSets.id,
			artist: catalogSets.artist,
			title: catalogSets.title,
			creator: catalogSets.creator
		})
		.from(catalogSets)
		.where(inArray(catalogSets.id, ids));
	return new Map(sets.map((set) => [set.id, `${set.artist} - ${set.title} (${set.creator})`]));
}

/** Today's and later dailies nobody has started yet, soonest first. */
export async function listUpcoming(): Promise<AdminDaily[]> {
	const rows = await db
		.select({
			id: dailyPuzzles.id,
			date: dailyPuzzles.puzzleDate,
			startId: dailyPuzzles.startBeatmapsetId,
			endId: dailyPuzzles.endBeatmapsetId
		})
		.from(dailyPuzzles)
		.where(and(gte(dailyPuzzles.puzzleDate, todayUtc()), not(played)))
		.orderBy(asc(dailyPuzzles.puzzleDate));

	const names = await setNames(rows.flatMap((row) => [row.startId, row.endId]));
	return rows.map((row) => ({
		...row,
		startName: names.get(row.startId) ?? null,
		endName: names.get(row.endId) ?? null
	}));
}

/** Adds a daily, or updates the one with the given id. Returns its id. */
export async function saveDaily(input: DailyInput, osuId: number): Promise<number> {
	const { id, date, startId, endId } = input;
	if (date < todayUtc()) error(400, 'That date has passed');
	if (startId === endId) error(400, 'Start and end must be different');

	const names = await setNames([startId, endId]);
	for (const setId of [startId, endId]) {
		if (!names.has(setId)) error(400, `There is no beatmapset ${setId}`);
	}

	const [sameDate] = await db
		.select({ id: dailyPuzzles.id })
		.from(dailyPuzzles)
		.where(eq(dailyPuzzles.puzzleDate, date));
	if (sameDate && sameDate.id !== id) error(409, `${date} already has a daily`);

	const values = { puzzleDate: date, startBeatmapsetId: startId, endBeatmapsetId: endId };

	if (id === null) {
		const [user] = await db.select({ id: users.id }).from(users).where(eq(users.osuId, osuId));
		const [row] = await db
			.insert(dailyPuzzles)
			.values({ ...values, createdByUserId: user?.id })
			.returning({ id: dailyPuzzles.id });
		return row.id;
	}

	const [current] = await db
		.select({ date: dailyPuzzles.puzzleDate, played: sql<boolean>`${played}` })
		.from(dailyPuzzles)
		.where(eq(dailyPuzzles.id, id));
	if (!current) error(404, 'That daily no longer exists');
	if (current.date < todayUtc() || current.played) {
		error(409, 'Someone has already started this daily');
	}

	await db.update(dailyPuzzles).set(values).where(eq(dailyPuzzles.id, id));
	return id;
}
