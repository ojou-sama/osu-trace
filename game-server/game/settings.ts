import { parseRulesets, type LobbySettings } from '#lib/shared/protocol.ts';

function parseId(value: unknown): number | null {
	return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null;
}

/** Applies the host's changes. Invalid values are ignored. */
export function mergeSettings(
	current: LobbySettings,
	partial: Partial<LobbySettings>
): LobbySettings {
	const next = { ...current };
	if (partial.visibility === 'public' || partial.visibility === 'private')
		next.visibility = partial.visibility;
	if (partial.mode === 'random' || partial.mode === 'fixed') next.mode = partial.mode;
	if (partial.startId !== undefined) next.startId = parseId(partial.startId);
	if (partial.endId !== undefined) next.endId = parseId(partial.endId);
	if (partial.scoring === 'clicks' || partial.scoring === 'time') next.scoring = partial.scoring;
	next.rulesets = parseRulesets(partial.rulesets) ?? next.rulesets;
	return next;
}
