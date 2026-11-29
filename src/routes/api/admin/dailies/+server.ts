import { error, json } from '@sveltejs/kit';
import { requireAdmin } from '#lib/server/auth/admin.ts';
import { saveDaily } from '#lib/server/game/daily-admin.ts';
import { parseDailyInput } from '#lib/shared/daily.ts';
import type { RequestHandler } from './$types';

/** Adds or updates a daily. */
export const PUT: RequestHandler = async ({ locals, request }) => {
	const user = await requireAdmin(locals);
	const input = parseDailyInput(await request.json().catch(() => null));
	if (!input) error(400, 'Fill in a date, a start and an end');
	return json({ id: await saveDaily(input, user.id) });
};
