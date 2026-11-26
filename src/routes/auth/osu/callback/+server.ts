import {
	getOsuUserFromCode,
	OAUTH_NEXT_COOKIE_NAME,
	OAUTH_STATE_COOKIE_NAME
} from '#lib/server/auth/osu-oauth.ts';
import { safePath } from '#lib/server/auth/redirect.ts';
import { clearAuthSessionCookie, setAuthSessionCookie } from '#lib/server/auth/session.ts';
import { upsertUser } from '#lib/server/auth/users.ts';
import type { RequestHandler } from './$types';
import { error, redirect } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ cookies, url }) => {
	const oauthError = url.searchParams.get('error');
	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state');

	if (oauthError) {
		clearAuthSessionCookie(cookies);
		redirect(302, '/?auth=denied');
	}

	if (!code || !state) {
		error(400, 'Missing OAuth callback parameters');
	}

	const expectedState = cookies.get(OAUTH_STATE_COOKIE_NAME);
	cookies.delete(OAUTH_STATE_COOKIE_NAME, { path: '/' });

	if (!expectedState || expectedState !== state) {
		error(400, 'Invalid OAuth state');
	}

	const nextPath = safePath(cookies.get(OAUTH_NEXT_COOKIE_NAME));
	cookies.delete(OAUTH_NEXT_COOKIE_NAME, { path: '/' });

	let user: App.OsuAuthUser;

	try {
		user = await getOsuUserFromCode(code);
	} catch {
		clearAuthSessionCookie(cookies);
		redirect(302, '/?auth=failed');
	}

	await upsertUser(user);
	setAuthSessionCookie(cookies, user);

	redirect(302, nextPath ?? `/profile/${user.id}`);
};
