import { clearAuthSessionCookie } from '#lib/server/auth/session.ts';
import type { RequestHandler } from './$types';
import { redirect } from '@sveltejs/kit';

export const POST: RequestHandler = ({ cookies }) => {
	clearAuthSessionCookie(cookies);
	// Home, because pages that need a login would send the player straight back through osu!.
	redirect(302, '/');
};
