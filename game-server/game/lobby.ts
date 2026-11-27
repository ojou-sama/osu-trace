// Actions in the lobby and between rounds.
import { beatmapsetKey, labelOf } from '#lib/shared/pages.ts';
import { CHAT_HISTORY, type LobbySettings } from '#lib/shared/protocol.ts';
import type { Room } from '../room.ts';
import { app } from '../app-client.ts';
import { UserFacingError, type Player } from '../types.ts';
import { makeChatMessage } from './chat.ts';
import * as round from './round.ts';
import { mergeSettings } from './settings.ts';

export async function configure(room: Room, player: Player, partial: Partial<LobbySettings>) {
	room.requireHost(player);
	if (room.phase !== 'lobby')
		throw new UserFacingError('bad_phase', 'Settings can only change in the lobby');
	if (room.kind === 'daily') return;

	room.settings = mergeSettings(room.settings, partial);
	room.broadcastState();
	await loadMapNames(room);
}

/** Names the chosen maps. A map that fails to load shows as "?". */
async function loadMapNames(room: Room) {
	const chosen = room.settings.rounds.flatMap(({ startId, endId }) => [startId, endId]);
	const unnamed = [...new Set(chosen)].filter((id) => id !== null && !room.mapNames.has(id));
	if (unnamed.length === 0) return;

	await Promise.allSettled(
		unnamed.map(async (id) => {
			const view = await app.page(beatmapsetKey(id!));
			if (view.type !== 'beatmapset') return;
			room.mapNames.set(id!, `${labelOf(view)} (${view.mapper.name})`);
		})
	);
	room.broadcastState();
}

/**
 * In the lobby this only shows who is ready: the host can start without everyone.
 * Between rounds, the next one starts once everyone is.
 */
export async function setReady(room: Room, player: Player, ready: boolean) {
	if (room.kind !== 'lobby') return;
	if (room.phase === 'playing' || (room.phase === 'ended' && !room.hasNextRound)) return;
	player.ready = ready === true;
	room.broadcastState();
	await round.maybeNextRound(room);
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
	if (room.phase !== 'ended' || room.kind !== 'lobby' || room.starting) return;

	room.phase = 'lobby';
	room.plan = [];
	room.roundIndex = 0;
	room.start = null;
	room.end = null;
	room.endId = null;
	for (const p of room.players.values()) {
		p.progress = null;
		p.ready = false;
		p.pathId = null;
		// Players who left during the round are no longer in the room.
		if (!p.connections.size && !p.leaveTimer) room.players.delete(p.id);
	}
	room.broadcastState();
}
