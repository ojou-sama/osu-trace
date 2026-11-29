import { isAdmin } from '#lib/server/auth/admin.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const user = locals.authUser;
	return {
		currentUser: user,
		// Only decides whether to show the link. Admin pages check for themselves.
		isAdmin: user ? await isAdmin(user.id).catch(() => false) : false
	};
};
