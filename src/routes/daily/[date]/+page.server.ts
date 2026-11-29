import { error } from '@sveltejs/kit';
import { todayUtc } from '#lib/server/game/daily.ts';
import { loadDailyPage } from '#lib/server/game/daily-page.ts';
import { isDate } from '#lib/shared/daily.ts';
import type { PageServerLoad } from './$types';

// The game connects from the browser only.
export const ssr = false;

export const load: PageServerLoad = ({ locals, params }) => {
	// Upcoming dailies stay hidden.
	if (!isDate(params.date) || params.date > todayUtc()) error(404, 'Not found');
	return loadDailyPage(locals, params.date);
};
