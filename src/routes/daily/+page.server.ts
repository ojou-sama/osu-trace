import { todayUtc } from '#lib/server/game/daily.ts';
import { loadDailyPage } from '#lib/server/game/daily-page.ts';
import type { PageServerLoad } from './$types';

// The game connects from the browser only.
export const ssr = false;

export const load: PageServerLoad = ({ locals }) => loadDailyPage(locals, todayUtc());
