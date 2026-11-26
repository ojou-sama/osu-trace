// Loads the backfill database into the catalog. Existing rows are kept.
// Usage: npm run catalog:load -- <path to difficulties_with_owners.db>
import { DatabaseSync } from 'node:sqlite';
import { catalogBeatmaps, catalogOwners, catalogSets } from '#lib/server/db/schema.ts';
import { client, db, insertInBatches } from '../db.ts';

const path = process.argv[2];
if (!path) throw new Error('Usage: npm run catalog:load -- <path to difficulties_with_owners.db>');

const source = new DatabaseSync(path, { readOnly: true });
const rows = <T>(sql: string) => source.prepare(sql).all() as T[];

const MODES: Record<string, number> = { osu: 0, taiko: 1, catch: 2, mania: 3 };
// Dates are UTC, like "2007-10-06 17:46:31".
const utc = (value: string | null) => (value ? new Date(`${value.replace(' ', 'T')}Z`) : null);

const sets = rows<Record<string, string | number | null>>(`
	SELECT beatmapset_id AS id, status, ranked_date, submit_date, artist, title, host_name, host_id
	FROM difficulties GROUP BY beatmapset_id`);
await insertInBatches(
	(batch) => db.insert(catalogSets).values(batch).onConflictDoNothing(),
	sets.map((row) => ({
		id: row.id as number,
		status: row.status as string,
		rankedDate: utc(row.ranked_date as string),
		submittedDate: utc(row.submit_date as string),
		artist: (row.artist as string | null) ?? '',
		title: row.title as string,
		creator: row.host_name as string,
		creatorId: row.host_id as number
	}))
);
console.log(`sets: ${sets.length}`);

const beatmaps = rows<Record<string, string | number>>(
	'SELECT beatmap_id AS id, beatmapset_id AS set_id, difficulty AS version, mode, star_rating AS stars FROM difficulties'
);
await insertInBatches(
	(batch) => db.insert(catalogBeatmaps).values(batch).onConflictDoNothing(),
	beatmaps.map((row) => ({
		id: row.id as number,
		setId: row.set_id as number,
		version: String(row.version),
		mode: MODES[row.mode as string],
		stars: row.stars as number
	}))
);
console.log(`beatmaps: ${beatmaps.length}`);

const owners = rows<{ beatmap_id: number; user_id: number; username: string | null }>(
	'SELECT beatmap_id, user_id, username FROM difficulty_owners'
);
await insertInBatches(
	(batch) => db.insert(catalogOwners).values(batch).onConflictDoNothing(),
	owners.map((row) => ({
		beatmapId: row.beatmap_id,
		userId: row.user_id,
		username: row.username ?? ''
	}))
);
console.log(`owners: ${owners.length}`);

await client.end();
