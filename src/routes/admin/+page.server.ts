import { requireAdmin } from '#lib/server/auth/admin.ts';
import { getPuzzle, todayUtc } from '#lib/server/game/daily.ts';
import { listUpcoming } from '#lib/server/game/daily-admin.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	await requireAdmin(locals);
	const today = todayUtc();
	const [dailies, todays] = await Promise.all([listUpcoming(), getPuzzle(today)]);
	// Today's is not listed once played, but a new daily still cannot go on that date.
	return { today, todayTaken: todays !== null, dailies };
};
