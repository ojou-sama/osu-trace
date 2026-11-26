import { json } from '@sveltejs/kit';
import { requireGameSecret } from '#lib/server/auth/game-secret.ts';
import { getResult, getTodaysPuzzle } from '#lib/server/game/daily.ts';
import type { RequestHandler } from './$types';

/** Today's puzzle for a player. 409 if they already finished it. */
export const GET: RequestHandler = async ({ request, url }) => {
	requireGameSecret(request);

	const puzzle = await getTodaysPuzzle();
	if (!puzzle) return json({ error: 'No daily puzzle today' }, { status: 404 });

	if (await getResult(puzzle.id, Number(url.searchParams.get('osuId')))) {
		return json({ error: 'Already played today' }, { status: 409 });
	}

	return json({
		puzzleId: puzzle.id,
		startId: puzzle.startBeatmapsetId,
		endId: puzzle.endBeatmapsetId
	});
};
