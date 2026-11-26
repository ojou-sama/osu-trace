import * as env from '$app/env/private';
import { error, json } from '@sveltejs/kit';
import { signWsToken } from '#lib/shared/token.ts';
import type { RequestHandler } from './$types';

/** A short-lived token that identifies the logged-in user to the game server. */
export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.authUser) error(401, 'Not logged in');

	const { id, username, avatarUrl } = locals.authUser;
	return json({ token: await signWsToken({ id, username, avatarUrl }, env.SESSION_SECRET) });
};
