import { and, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { dailyAttempts, dailyPuzzles, users } from '#lib/server/db/schema.ts';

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
