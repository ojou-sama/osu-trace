import { error, redirect } from '@sveltejs/kit';
import { getGameUrl } from '#lib/server/game/connection.ts';
import type { PageServerLoad } from './$types';

// The game connects from the browser only.
export const ssr = false;

export const load: PageServerLoad = async ({ locals, params }) => {
	if (!/^[a-z0-9]{4,12}$/.test(params.id)) error(404, 'Lobby not found');
	if (!locals.authUser) redirect(302, `/auth/osu/login?next=/games/${params.id}`);

	return {
		userId: locals.authUser.id,
		roomId: `lobby-${params.id}`,
		gameUrl: getGameUrl()
	};
};
