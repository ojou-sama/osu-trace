import {
	MAX_ROUNDS,
	MAX_TIME_LIMIT,
	MIN_TIME_LIMIT,
	parseRulesets,
	type LobbySettings,
	type RoundPick
} from '#lib/shared/protocol.ts';

function parseId(value: unknown): number | null {
	return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null;
}

function parseRounds(value: unknown): RoundPick[] | null {
	if (!Array.isArray(value) || value.length < 1 || value.length > MAX_ROUNDS) return null;
	return value.map((round: Partial<RoundPick> | null) => ({
		startId: parseId(round?.startId),
		endId: parseId(round?.endId)
	}));
}

/** Applies the host's changes. Invalid values are ignored. */
export function mergeSettings(
	current: LobbySettings,
	partial: Partial<LobbySettings>
): LobbySettings {
	const next = { ...current };
	if (partial.visibility === 'public' || partial.visibility === 'private')
		next.visibility = partial.visibility;
	next.rounds = parseRounds(partial.rounds) ?? next.rounds;
	if (partial.scoring === 'clicks' || partial.scoring === 'time') next.scoring = partial.scoring;
	const limit = partial.timeLimit;
	if (Number.isInteger(limit) && limit! >= MIN_TIME_LIMIT && limit! <= MAX_TIME_LIMIT)
		next.timeLimit = limit!;
	next.rulesets = parseRulesets(partial.rulesets) ?? next.rulesets;
	return next;
}
