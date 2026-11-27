// The logged in player's favorite flag on one of their own paths.
import { error, json } from '@sveltejs/kit';
import { isFavorite, setFavorite } from '#lib/server/game/paths.ts';
import type { RequestHandler } from './$types';

function check(locals: App.Locals, id: string) {
	if (!locals.authUser) error(401, 'Log in first');
	const pathId = Number(id);
	if (!Number.isInteger(pathId) || pathId <= 0 || pathId > 2 ** 31 - 1) error(404, 'Not found');
	return { pathId, osuId: locals.authUser.id };
}

async function change(locals: App.Locals, id: string, favorite: boolean) {
	const { pathId, osuId } = check(locals, id);
	if (!(await setFavorite(pathId, osuId, favorite))) error(404, 'Not found');
	return json({ favorite });
}

export const GET: RequestHandler = async ({ locals, params }) => {
	const { pathId, osuId } = check(locals, params.id);
	const favorite = await isFavorite(pathId, osuId);
	if (favorite === null) error(404, 'Not found');
	return json({ favorite });
};

export const PUT: RequestHandler = ({ locals, params }) => change(locals, params.id, true);
export const DELETE: RequestHandler = ({ locals, params }) => change(locals, params.id, false);
