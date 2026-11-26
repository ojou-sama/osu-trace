import { and, eq, exists, inArray, sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { catalogBeatmaps, catalogSets } from '#lib/server/db/schema.ts';
import type { Ruleset } from '#lib/shared/protocol.ts';

const RULESET_MODE: Record<Ruleset, number> = { osu: 0, taiko: 1, fruits: 2, mania: 3 };

/** Two different sets that have a difficulty in one of the given modes. */
export async function pickRandomPair(
	rulesets: Ruleset[]
): Promise<{ startId: number; endId: number }> {
	const modes = rulesets.map((ruleset) => RULESET_MODE[ruleset]);
	const [start, end] = await db
		.select({ id: catalogSets.id })
		.from(catalogSets)
		.where(
			exists(
				db
					.select({ one: sql`1` })
					.from(catalogBeatmaps)
					.where(
						and(eq(catalogBeatmaps.setId, catalogSets.id), inArray(catalogBeatmaps.mode, modes))
					)
			)
		)
		.orderBy(sql`random()`)
		.limit(2);

	if (!end) throw new Error('The catalog has too few beatmapsets to pick from');
	return { startId: start.id, endId: end.id };
}
