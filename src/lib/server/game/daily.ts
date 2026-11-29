import { and, desc, eq, inArray, lt } from 'drizzle-orm';
import { describeKeys } from '#lib/server/catalog/describe.ts';
import { cardColumns, toCard } from '#lib/server/catalog/views.ts';
import { db } from '#lib/server/db/index.ts';
import {
	catalogSets,
	dailyAttempts,
	dailyPuzzles,
	dailyRuns,
	games,
	paths,
	users
} from '#lib/server/db/schema.ts';
import { isDate } from '#lib/shared/daily.ts';
import type { PageKey } from '#lib/shared/pages.ts';
import type { DailyRun, SavedRun } from '#lib/shared/protocol.ts';

const MAX_PAST = 100;

/** Puzzles are keyed by UTC date. */
export function todayUtc(): string {
	return new Date().toISOString().slice(0, 10);
}

/** The puzzle of today or an earlier day. Later ones stay hidden. */
export async function getPuzzle(date: string) {
	if (!isDate(date) || date > todayUtc()) return null;
	const [puzzle] = await db.select().from(dailyPuzzles).where(eq(dailyPuzzles.puzzleDate, date));
	return puzzle ?? null;
}

const userIdOf = (osuId: number) =>
	db.select({ id: users.id }).from(users).where(eq(users.osuId, osuId));

/** A player's finished daily, or null if they have not finished it. */
export async function getResult(puzzleId: number, osuId: number) {
	const [attempt] = await db
		.select({
			moveCount: dailyAttempts.moveCount,
			finished: dailyAttempts.finished,
			gameId: dailyAttempts.gameId,
			userId: dailyAttempts.userId
		})
		.from(dailyAttempts)
		.where(
			and(eq(dailyAttempts.dailyPuzzleId, puzzleId), inArray(dailyAttempts.userId, userIdOf(osuId)))
		);
	return attempt ?? null;
}

/** A finished daily with its path and time, or null. */
export async function getCompleted(puzzleId: number, osuId: number) {
	const attempt = await getResult(puzzleId, osuId);
	if (!attempt) return null;

	const [path] = await db
		.select({
			id: paths.id,
			durationMs: paths.durationMs,
			data: paths.pathData,
			favoritedAt: paths.favoritedAt,
			startedAt: games.startedAt
		})
		.from(paths)
		.innerJoin(games, eq(games.id, paths.gameId))
		.where(and(eq(paths.gameId, attempt.gameId), eq(paths.userId, attempt.userId)));

	const keys = (path?.data ?? []) as PageKey[];
	const describe = await describeKeys(keys);
	return {
		finished: attempt.finished,
		moves: attempt.moveCount,
		durationMs: path?.durationMs ?? null,
		steps: keys.map(describe),
		pathId: path?.id ?? null,
		favorited: !!path?.favoritedAt,
		/** The UTC day it was started on. */
		playedOn: path?.startedAt?.toISOString().slice(0, 10) ?? null
	};
}

export async function getRun(puzzleId: number, osuId: number): Promise<DailyRun | null> {
	const [row] = await db
		.select({ state: dailyRuns.state })
		.from(dailyRuns)
		.where(and(eq(dailyRuns.dailyPuzzleId, puzzleId), inArray(dailyRuns.userId, userIdOf(osuId))));
	return (row?.state as DailyRun | undefined) ?? null;
}

export async function saveRun({ puzzleId, osuId, run }: SavedRun) {
	// Logging in made the user.
	const [user] = await userIdOf(osuId);
	if (!user || (await getResult(puzzleId, osuId))) return;

	await db
		.insert(dailyRuns)
		.values({ dailyPuzzleId: puzzleId, userId: user.id, state: run })
		.onConflictDoUpdate({
			target: [dailyRuns.dailyPuzzleId, dailyRuns.userId],
			set: { state: run }
		});
}

/** Cards for sets by id. A set missing from the catalog still shows, as "?". */
async function cardsOf(ids: number[]) {
	const sets = ids.length
		? await db.select(cardColumns).from(catalogSets).where(inArray(catalogSets.id, ids))
		: [];
	const byId = new Map(sets.map((set) => [set.id, set]));
	return (id: number) =>
		toCard(byId.get(id) ?? { id, artist: '', title: '', creator: '', creatorId: 0 });
}

export async function getMaps(puzzle: { startBeatmapsetId: number; endBeatmapsetId: number }) {
	const cardOf = await cardsOf([puzzle.startBeatmapsetId, puzzle.endBeatmapsetId]);
	return { start: cardOf(puzzle.startBeatmapsetId), end: cardOf(puzzle.endBeatmapsetId) };
}

/** Today's puzzle for the home page, or null if there is none. */
export async function getDailySummary(osuId: number | null) {
	const puzzle = await getPuzzle(todayUtc());
	if (!puzzle) return null;

	return {
		...(await getMaps(puzzle)),
		result: osuId === null ? null : await getResult(puzzle.id, osuId)
	};
}

export type DailySummary = NonNullable<Awaited<ReturnType<typeof getDailySummary>>>;

/** Earlier dailies, newest first, with how the player did on each. */
export async function listPast(osuId: number) {
	const puzzles = await db
		.select()
		.from(dailyPuzzles)
		.where(lt(dailyPuzzles.puzzleDate, todayUtc()))
		.orderBy(desc(dailyPuzzles.puzzleDate))
		.limit(MAX_PAST);
	if (puzzles.length === 0) return [];

	const ids = puzzles.map((puzzle) => puzzle.id);
	const [cardOf, attempts, runs] = await Promise.all([
		cardsOf(puzzles.flatMap((p) => [p.startBeatmapsetId, p.endBeatmapsetId])),
		db
			.select()
			.from(dailyAttempts)
			.where(
				and(
					inArray(dailyAttempts.dailyPuzzleId, ids),
					inArray(dailyAttempts.userId, userIdOf(osuId))
				)
			),
		db
			.select({ puzzleId: dailyRuns.dailyPuzzleId })
			.from(dailyRuns)
			.where(and(inArray(dailyRuns.dailyPuzzleId, ids), inArray(dailyRuns.userId, userIdOf(osuId))))
	]);
	const attemptOf = new Map(attempts.map((attempt) => [attempt.dailyPuzzleId, attempt]));
	const started = new Set(runs.map((run) => run.puzzleId));

	return puzzles.map((puzzle) => {
		const attempt = attemptOf.get(puzzle.id);
		return {
			date: puzzle.puzzleDate,
			start: cardOf(puzzle.startBeatmapsetId),
			end: cardOf(puzzle.endBeatmapsetId),
			status: attempt
				? attempt.finished
					? `${attempt.moveCount} moves`
					: 'Gave up'
				: started.has(puzzle.id)
					? 'Continue'
					: 'Play'
		};
	});
}

export type PastDaily = Awaited<ReturnType<typeof listPast>>[number];

export function msUntilReset(now = Date.now()): number {
	const next = new Date(now);
	next.setUTCHours(24, 0, 0, 0);
	return next.getTime() - now;
}
