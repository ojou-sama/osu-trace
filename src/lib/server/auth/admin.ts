import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { users } from '#lib/server/db/schema.ts';

/** Admins are marked by hand in the database (users.is_admin). */
export async function isAdmin(osuId: number): Promise<boolean> {
	const [row] = await db
		.select({ isAdmin: users.isAdmin })
		.from(users)
		.where(eq(users.osuId, osuId));
	return row?.isAdmin ?? false;
}

/** Everyone else gets a 404, so admin pages do not show that they exist. */
export async function requireAdmin(locals: App.Locals): Promise<App.OsuAuthUser> {
	const user = locals.authUser;
	if (!user || !(await isAdmin(user.id))) error(404, 'Not found');
	return user;
}
