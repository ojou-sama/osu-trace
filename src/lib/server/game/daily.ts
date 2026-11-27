import { and, eq, inArray } from 'drizzle-orm';
import { cardColumns, toCard } from '#lib/server/catalog/views.ts';
import { db } from '#lib/server/db/index.ts';
import { catalogSets, dailyAttempts, dailyPuzzles, users } from '#lib/server/db/schema.ts';

/** Puzzles are keyed by UTC date. */
export function todayUtc(): string {
	return new Date().toISOString().slice(0, 10);
}

export async function getTodaysPuzzle() {
	const [puzzle] = await db
		.select()
		.from(dailyPuzzles)
		.where(eq(dailyPuzzles.puzzleDate, todayUtc()))
		.limit(1);
	return puzzle ?? null;
}

/** A player's finished daily, or null if they have not finished it. */
export async function getResult(puzzleId: number, osuId: number) {
	const [attempt] = await db
		.select({ moveCount: dailyAttempts.moveCount, finished: dailyAttempts.finished })
		.from(dailyAttempts)
		.innerJoin(users, eq(users.id, dailyAttempts.userId))
		.where(and(eq(dailyAttempts.dailyPuzzleId, puzzleId), eq(users.osuId, osuId)))
		.limit(1);
	return attempt ?? null;
}

/** Today's puzzle for the home page, or null if there is none. */
export async function getDailySummary(osuId: number | null) {
	const puzzle = await getTodaysPuzzle();
	if (!puzzle) return null;

	const ids = [puzzle.startBeatmapsetId, puzzle.endBeatmapsetId];
	const sets = await db.select(cardColumns).from(catalogSets).where(inArray(catalogSets.id, ids));
	// A set missing from the catalog still shows, as "?".
	const [start, end] = ids.map((id) =>
		toCard(
			sets.find((set) => set.id === id) ?? { id, artist: '', title: '', creator: '', creatorId: 0 }
		)
	);

	return { start, end, result: osuId === null ? null : await getResult(puzzle.id, osuId) };
}

export type DailySummary = NonNullable<Awaited<ReturnType<typeof getDailySummary>>>;

export function msUntilReset(now = Date.now()): number {
	const next = new Date(now);
	next.setUTCHours(24, 0, 0, 0);
	return next.getTime() - now;
}
