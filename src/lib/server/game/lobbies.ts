import type { LobbyInfo } from '#lib/shared/protocol.ts';
import { getGameUrl } from './connection.ts';

/** Public lobbies, or null if the game server cannot be reached. */
export async function listLobbies(fetch: typeof globalThis.fetch): Promise<LobbyInfo[] | null> {
	try {
		const res = await fetch(`${getGameUrl()}/lobbies`);
		return res.ok ? ((await res.json()) as { lobbies: LobbyInfo[] }).lobbies : null;
	} catch {
		return null;
	}
}
