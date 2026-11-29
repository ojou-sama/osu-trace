import { requireGameSecret } from '#lib/server/auth/game-secret.ts';
import { saveChat } from '#lib/server/game/save.ts';
import type { LobbyChat } from '#lib/shared/protocol.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	requireGameSecret(request);
	const { lobbyId, chat } = (await request.json()) as LobbyChat;
	await saveChat(lobbyId, chat);
	return new Response(null, { status: 204 });
};
