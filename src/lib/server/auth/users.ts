import { eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { users } from '#lib/server/db/schema.ts';

/** Creates or updates a user and returns our id for them. */
export async function upsertUser(osu: {
	id: number;
	username: string;
	avatarUrl: string;
}): Promise<number> {
	const [row] = await db
		.insert(users)
		.values({ osuId: osu.id, username: osu.username, avatarUrl: osu.avatarUrl })
		.onConflictDoUpdate({
			target: users.osuId,
			set: { username: osu.username, avatarUrl: osu.avatarUrl, updatedAt: new Date() }
		})
		.returning({ id: users.id });

	return row.id;
}

export async function getUsername(osuId: number): Promise<string | null> {
	const [row] = await db
		.select({ username: users.username })
		.from(users)
		.where(eq(users.osuId, osuId));
	return row?.username ?? null;
}
