import { redirect } from '@sveltejs/kit';
import { getGameUrl } from '#lib/server/game/connection.ts';
import type { PageServerLoad } from './$types';

// The game connects from the browser only.
export const ssr = false;

export const load: PageServerLoad = async ({ locals, params }) => {
	const code = params.id.toLowerCase();
	const valid = /^[a-z]{4}$/.test(code);
	if (!locals.authUser) redirect(302, `/auth/osu/login?next=/games/${valid ? code : ''}`);

	return {
		userId: locals.authUser.id,
		// Null for what cannot be a lobby code.
		roomId: valid ? `lobby-${code}` : null,
		gameUrl: getGameUrl()
	};
};
