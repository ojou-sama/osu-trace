import { requireAdmin } from '#lib/server/auth/admin.ts';
import { todayUtc } from '#lib/server/game/daily.ts';
import { listUpcoming } from '#lib/server/game/daily-admin.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	await requireAdmin(locals);
	return { today: todayUtc(), dailies: await listUpcoming() };
};
