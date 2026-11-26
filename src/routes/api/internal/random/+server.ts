import { json } from '@sveltejs/kit';
import { requireGameSecret } from '#lib/server/auth/game-secret.ts';
import { pickRandomPair } from '#lib/server/catalog/random.ts';
import { parseRulesets } from '#lib/shared/protocol.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request, url }) => {
	requireGameSecret(request);

	const rulesets = parseRulesets((url.searchParams.get('rulesets') ?? '').split(','));
	return json(await pickRandomPair(rulesets ?? ['osu']));
};
