import { error, json } from '@sveltejs/kit';
import { requireAdmin } from '#lib/server/auth/admin.ts';
import { setNames } from '#lib/server/game/daily-admin.ts';
import type { RequestHandler } from './$types';

/** A beatmapset's name, to preview a typed id. */
export const GET: RequestHandler = async ({ locals, params }) => {
	await requireAdmin(locals);
	const id = Number(params.id);
	const valid = Number.isInteger(id) && id > 0 && id < 2 ** 31;
	const name = valid ? (await setNames([id])).get(id) : undefined;
	if (!name) error(404, 'Not found');
	return json({ name });
};
