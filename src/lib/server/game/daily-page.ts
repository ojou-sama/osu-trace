// What the daily pages show.
import { redirect } from '@sveltejs/kit';
import { getGameUrl } from './connection.ts';
import {
	getCompleted,
	getMaps,
	getPuzzle,
	getRun,
	listPast,
	todayUtc,
	type PastDaily
} from './daily.ts';

/** Today's daily, or an earlier one, with the list of past ones. */
export async function loadDailyPage(locals: App.Locals, date: string) {
	const user = locals.authUser;
	if (!user) {
		const next = date === todayUtc() ? '/daily' : `/daily/${date}`;
		redirect(302, `/auth/osu/login?next=${next}`);
	}

	const [row, past] = await Promise.all([getPuzzle(date), listPast(user.id)]);
	return {
		daily: {
			date,
			isToday: date === todayUtc(),
			userId: user.id,
			gameUrl: getGameUrl(),
			puzzle: row && (await describe(row, user.id))
		},
		past: past satisfies PastDaily[]
	};
}

async function describe(puzzle: NonNullable<Awaited<ReturnType<typeof getPuzzle>>>, osuId: number) {
	const [maps, result, run] = await Promise.all([
		getMaps(puzzle),
		getCompleted(puzzle.id, osuId),
		getRun(puzzle.id, osuId)
	]);
	return { ...maps, result, started: run !== null };
}

export type DailyPage = Awaited<ReturnType<typeof loadDailyPage>>['daily'];
