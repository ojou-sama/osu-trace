// Which maps each round of a game uses.
import { beatmapsetKey } from '#lib/shared/pages.ts';
import type { RoundPick, Ruleset } from '#lib/shared/protocol.ts';
import { app } from '../app-client.ts';
import { UserFacingError } from '../types.ts';

export type RoundMaps = { startId: number; endId: number };

/** Fills in the random maps and checks the chosen ones. */
export function planRounds(picks: RoundPick[], rulesets: Ruleset[]): Promise<RoundMaps[]> {
	return Promise.all(picks.map((pick, i) => planRound(pick, rulesets, `Round ${i + 1}`)));
}

async function planRound(pick: RoundPick, rulesets: Ruleset[], name: string): Promise<RoundMaps> {
	if (pick.startId !== null && pick.startId === pick.endId) {
		throw new UserFacingError('bad_settings', `${name}: start and end must be different`);
	}
	for (const id of [pick.startId, pick.endId]) {
		if (id !== null) await checkExists(id, name);
	}
	if (pick.startId !== null && pick.endId !== null) {
		return { startId: pick.startId, endId: pick.endId };
	}

	// The pair is two different sets, so one of them always differs from a chosen map.
	const pair = await app.pickRandom(rulesets);
	const startId = pick.startId ?? (pair.startId !== pick.endId ? pair.startId : pair.endId);
	const endId = pick.endId ?? (pair.endId !== startId ? pair.endId : pair.startId);
	return { startId, endId };
}

async function checkExists(id: number, name: string) {
	await app.page(beatmapsetKey(id)).catch((error) => {
		if (!(error instanceof UserFacingError) || error.code !== 'not_found') throw error;
		throw new UserFacingError('bad_settings', `${name}: there is no beatmapset ${id}`);
	});
}
