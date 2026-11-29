import { error, json } from '@sveltejs/kit';
import { createLobby } from '#lib/server/game/lobbies.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, fetch }) => {
	if (!locals.authUser) error(401, 'Log in first');
	const code = await createLobby(fetch);
	if (!code) error(503, 'Could not reach the game server');
	return json({ code });
};
