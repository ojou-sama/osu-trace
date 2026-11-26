// Usage: npm run db:seed-daily -- <YYYY-MM-DD> <startBeatmapsetId> <endBeatmapsetId>
import { sql } from 'drizzle-orm';
import { dailyPuzzles } from '#lib/server/db/schema.ts';
import { client, db } from './db.ts';

const [date, startId, endId] = process.argv.slice(2);

if (
	!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') ||
	!Number(startId) ||
	!Number(endId) ||
	startId === endId
) {
	throw new Error(
		'Usage: npm run db:seed-daily -- <YYYY-MM-DD> <startBeatmapsetId> <endBeatmapsetId>'
	);
}

await db
	.insert(dailyPuzzles)
	.values({ puzzleDate: date, startBeatmapsetId: Number(startId), endBeatmapsetId: Number(endId) })
	.onConflictDoUpdate({
		target: dailyPuzzles.puzzleDate,
		set: {
			startBeatmapsetId: sql`excluded.start_beatmapset_id`,
			endBeatmapsetId: sql`excluded.end_beatmapset_id`
		}
	});

console.log(`Daily puzzle for ${date}: ${startId} -> ${endId}`);
await client.end();
