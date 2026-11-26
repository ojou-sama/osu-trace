import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '#lib/server/db/schema.ts';

export const client = postgres(process.env.DATABASE_URL!);
export const db = drizzle(client, { schema });

/** Inserts rows in batches. */
export async function insertInBatches<T extends object>(
	insert: (rows: T[]) => PromiseLike<unknown>,
	rows: T[],
	size = 2000
) {
	for (let i = 0; i < rows.length; i += size) await insert(rows.slice(i, i + size));
}
