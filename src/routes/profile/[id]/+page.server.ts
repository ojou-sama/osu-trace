import { error } from '@sveltejs/kit';
import { getUsername } from '#lib/server/auth/users.ts';
import { getMapperName } from '#lib/server/catalog/pages.ts';
import { listFavorites, listRecentLobbies } from '#lib/server/game/paths.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const id = Number(params.id);
	if (!Number.isInteger(id) || id <= 0 || id > 2 ** 31 - 1) error(404, 'Profile not found');

	const isOwn = locals.authUser?.id === id;
	const [favorites, lobbies] = await Promise.all([
		listFavorites(id, isOwn),
		listRecentLobbies(id)
	]);

	return {
		username: (await getUsername(id)) ?? (await getMapperName(id)) ?? '?',
		isOwn,
		favorites,
		lobbies
	};
};
