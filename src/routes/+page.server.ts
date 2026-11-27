import { getDailySummary, msUntilReset } from '#lib/server/game/daily.ts';
import { listLobbies } from '#lib/server/game/lobbies.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, locals }) => {
	const [lobbies, daily] = await Promise.all([
		listLobbies(fetch),
		// The lobbies still show if the daily cannot be loaded.
		getDailySummary(locals.authUser?.id ?? null).catch((error) => {
			console.error('Could not load the daily', error);
			return 'unavailable' as const;
		})
	]);

	return { lobbies, daily, resetsInMs: msUntilReset() };
};
