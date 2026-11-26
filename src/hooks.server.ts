import { readAuthSessionCookie } from '#lib/server/auth/session.ts';
import type { Handle } from '@sveltejs/kit/hooks';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.authUser = readAuthSessionCookie(event.cookies);
	return resolve(event);
};
