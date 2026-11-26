import { dev } from '$app/env';
import {
	buildOsuLoginUrl,
	OAUTH_NEXT_COOKIE_NAME,
	OAUTH_STATE_COOKIE_NAME
} from '#lib/server/auth/osu-oauth.ts';
import { safePath } from '#lib/server/auth/redirect.ts';
import type { RequestHandler } from './$types';
import { randomBytes } from 'node:crypto';
import { redirect } from '@sveltejs/kit';

const COOKIE_OPTIONS = {
	path: '/',
	httpOnly: true,
	sameSite: 'lax',
	secure: !dev,
	maxAge: 60 * 10
} as const;

export const GET: RequestHandler = ({ cookies, url }) => {
	const state = randomBytes(18).toString('base64url');
	const next = safePath(url.searchParams.get('next'));

	cookies.set(OAUTH_STATE_COOKIE_NAME, state, COOKIE_OPTIONS);

	if (next) {
		cookies.set(OAUTH_NEXT_COOKIE_NAME, next, COOKIE_OPTIONS);
	} else {
		cookies.delete(OAUTH_NEXT_COOKIE_NAME, { path: '/' });
	}

	redirect(302, buildOsuLoginUrl(state), { external: ['https://osu.ppy.sh'] });
};
