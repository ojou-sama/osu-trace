import type { WebSocket } from 'ws';
import type { ClientMessage } from '#lib/shared/protocol.ts';
import * as lobby from './game/lobby.ts';
import * as presence from './game/presence.ts';
import * as round from './game/round.ts';
import { spectate } from './game/spectate.ts';
import type { Room } from './room.ts';
import { findRoom } from './rooms.ts';
import type { Player } from './types.ts';

export async function handleMessage(roomId: string, userId: number, ws: WebSocket, raw: string) {
	const room = findRoom(roomId);
	const player = room?.players.get(userId);
	if (!room || !player || raw.length > 2000) return;

	let message: ClientMessage;
	try {
		message = JSON.parse(raw) as ClientMessage;
	} catch {
		return;
	}

	try {
		await dispatch(room, player, ws, message);
	} catch (error) {
		room.reportError(ws, error);
	}
}

async function dispatch(room: Room, player: Player, ws: WebSocket, message: ClientMessage) {
	switch (message?.t) {
		case 'configure':
			return lobby.configure(room, player, message.settings);
		case 'transfer':
			return lobby.transferHost(room, player, message.userId);
		case 'kick':
			return presence.kick(room, player, message.userId);
		case 'chat':
			return lobby.chat(room, player, message.text);
		case 'lobby':
			return lobby.returnToLobby(room, player);
		case 'spectate':
			return spectate(room, player, message.userId);
		case 'ready':
			return lobby.setReady(room, player, message.ready);
		case 'start':
			return round.hostStart(room, player);
		case 'move':
			return round.move(room, player, 'move', message.key);
		case 'back':
			return round.move(room, player, 'back');
		case 'more':
			return round.loadMore(room, player);
		case 'exact':
			return round.setExact(room, player, message.exact);
		case 'giveup':
			return round.giveUp(room, player);
		case 'end':
			return round.forceEnd(room, player);
		case 'leave':
			return presence.leave(room, player, ws);
	}
}
