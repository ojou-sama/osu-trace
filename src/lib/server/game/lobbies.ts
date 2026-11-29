import * as env from '$app/env/private';
import type { LobbyInfo } from '#lib/shared/protocol.ts';
import { getGameUrl } from './connection.ts';

/** The code of a new lobby, or null if the game server cannot be reached. */
export async function createLobby(fetch: typeof globalThis.fetch): Promise<string | null> {
	try {
		const res = await fetch(`${getGameUrl()}/lobbies`, {
			method: 'POST',
			headers: { 'x-game-secret': env.GAME_SECRET }
		});
		return res.ok ? ((await res.json()) as { code: string }).code : null;
	} catch {
		return null;
	}
}

/** Public lobbies, or null if the game server cannot be reached. */
export async function listLobbies(fetch: typeof globalThis.fetch): Promise<LobbyInfo[] | null> {
	try {
		const res = await fetch(`${getGameUrl()}/lobbies`);
		return res.ok ? ((await res.json()) as { lobbies: LobbyInfo[] }).lobbies : null;
	} catch {
		return null;
	}
}
