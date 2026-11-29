import { json } from '@sveltejs/kit';
import { requireGameSecret } from '#lib/server/auth/game-secret.ts';
import { getPuzzle, getResult } from '#lib/server/game/daily.ts';
import type { RequestHandler } from './$types';

/** A day's puzzle for a player. 409 if they already finished it. */
export const GET: RequestHandler = async ({ request, url }) => {
	requireGameSecret(request);

	const puzzle = await getPuzzle(url.searchParams.get('date') ?? '');
	if (!puzzle) return json({ error: 'No daily puzzle that day' }, { status: 404 });

	const osuId = Number(url.searchParams.get('osuId'));
	if (await getResult(puzzle.id, osuId)) {
		return json({ error: 'Already played' }, { status: 409 });
	}

	return json({
		puzzleId: puzzle.id,
		startId: puzzle.startBeatmapsetId,
		endId: puzzle.endBeatmapsetId
	});
};
