// Actions in the lobby and between rounds.
import { beatmapsetKey } from '#lib/shared/pages.ts';
import { CHAT_HISTORY, type LobbySettings } from '#lib/shared/protocol.ts';
import type { Room } from '../room.ts';
import { UserFacingError, type Player } from '../types.ts';
import { makeChatMessage } from './chat.ts';
import { mergeSettings } from './settings.ts';

export async function configure(room: Room, player: Player, partial: Partial<LobbySettings>) {
	room.requireHost(player);
	if (room.phase !== 'lobby')
		throw new UserFacingError('bad_phase', 'Settings can only change in the lobby');
	if (room.kind === 'daily') return;

	room.settings = mergeSettings(room.settings, partial);

	// Load the chosen maps so their names can be shown. A map that fails to load shows as "?".
	const chosen = [room.settings.startId, room.settings.endId].filter((id) => id !== null);
	await Promise.allSettled(chosen.map((id) => room.getView(beatmapsetKey(id))));

	room.broadcastState();
}

/** Shows who is ready. The host can start without everyone. */
export function setReady(room: Room, player: Player, ready: boolean) {
	if (room.kind !== 'lobby' || room.phase !== 'lobby') return;
	player.ready = ready === true;
	room.broadcastState();
}

export function transferHost(room: Room, player: Player, userId: number) {
	room.requireHost(player);
	if (room.kind !== 'lobby' || !room.players.has(userId)) return;
	room.hostId = userId;
	room.broadcastState();
}

export function chat(room: Room, player: Player, text: unknown) {
	if (room.kind !== 'lobby') return;
	const message = makeChatMessage(player, text, ++room.chatSeq);
	if (!message) return;

	room.chat = [...room.chat.slice(-(CHAT_HISTORY - 1)), message];
	room.roundChat.push(message);
	room.broadcast({ t: 'chat', message });
}

export function returnToLobby(room: Room, player: Player) {
	room.requireHost(player);
	if (room.phase !== 'ended' || room.kind !== 'lobby') return;

	room.phase = 'lobby';
	room.start = null;
	room.end = null;
	room.endId = null;
	for (const p of room.players.values()) {
		p.progress = null;
		// Players who left during the round are no longer in the room.
		if (!p.connections.size && !p.leaveTimer) room.players.delete(p.id);
	}
	room.broadcastState();
}
