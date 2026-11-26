import { getGameUrl } from '#lib/server/game/connection.ts';
import type { LobbyInfo } from '#lib/shared/protocol.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch }) => {
	let lobbies: LobbyInfo[] = [];
	let unavailable = false;

	try {
		const res = await fetch(`${getGameUrl()}/lobbies`);
		if (res.ok) lobbies = ((await res.json()) as { lobbies: LobbyInfo[] }).lobbies;
		else unavailable = true;
	} catch {
		unavailable = true;
	}

	return { lobbies, unavailable };
};
