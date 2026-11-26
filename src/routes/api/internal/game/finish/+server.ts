import { json } from '@sveltejs/kit';
import { requireGameSecret } from '#lib/server/auth/game-secret.ts';
import { saveGame } from '#lib/server/game/save.ts';
import type { FinishedGame } from '#lib/shared/protocol.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	requireGameSecret(request);
	const game = (await request.json()) as FinishedGame;
	return json({ gameId: await saveGame(game) });
};
