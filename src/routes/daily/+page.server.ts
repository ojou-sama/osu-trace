import { redirect } from '@sveltejs/kit';
import { getResult, getTodaysPuzzle } from '#lib/server/game/daily.ts';
import { getGameUrl } from '#lib/server/game/connection.ts';
import type { PageServerLoad } from './$types';

// The game connects from the browser only.
export const ssr = false;

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.authUser) redirect(302, '/auth/osu/login?next=/daily');

	const puzzle = await getTodaysPuzzle();
	if (!puzzle) return { state: 'none' as const };

	const result = await getResult(puzzle.id, locals.authUser.id);
	if (result) return { state: 'played' as const, date: puzzle.puzzleDate, ...result };

	return {
		state: 'ready' as const,
		date: puzzle.puzzleDate,
		userId: locals.authUser.id,
		gameUrl: getGameUrl()
	};
};
