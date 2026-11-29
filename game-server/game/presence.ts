// Joining and leaving a room.
import type { WebSocket } from 'ws';
import type { WsTokenPayload } from '#lib/shared/token.ts';
import { app } from '../app-client.ts';
import type { Room } from '../room.ts';
import { claimRoom, closeRoom, findRoom, keepRoom, openRoom, releaseUser } from '../rooms.ts';
import { DISCONNECT_GRACE_MS, kindOf, MAX_LOBBY_PLAYERS, type Player } from '../types.ts';
import * as round from './round.ts';

export async function join(roomId: string, user: WsTokenPayload, ws: WebSocket) {
	// Lobbies are only made by `createLobby`, so a closed one stays closed.
	const room = kindOf(roomId) === 'daily' ? openRoom(roomId) : findRoom(roomId);
	if (!room) {
		const message = "This room doesn't exist";
		ws.send(JSON.stringify({ t: 'error', code: 'no_room', message }));
		ws.close();
		return;
	}
	const refuse = (code: string, message: string) => {
		room.sendError(ws, code, message);
		ws.close();
	};

	if (room.kicked.has(user.id)) return refuse('kicked', 'You were kicked from this lobby');

	const existing = room.players.get(user.id);
	if (!existing) {
		if (room.kind === 'daily' && !room.id.startsWith(`daily-${user.id}-`)) {
			return refuse('forbidden', 'This is not your daily room');
		}
		if (room.kind === 'lobby' && room.players.size >= MAX_LOBBY_PLAYERS) {
			return refuse('room_full', 'This lobby is full');
		}
	}
	if (!claimRoom(user.id, room.id)) {
		return refuse('already_in_game', 'You are already in a game');
	}

	const player = existing ?? addPlayer(room, user);
	keepRoom(room);
	if (player.leaveTimer) clearTimeout(player.leaveTimer);
	player.leaveTimer = null;
	player.connections.add(ws);

	// Joining mid-round starts on the start page.
	if (room.phase === 'playing' && !player.progress) {
		await round.beginPlayer(room, player).catch((error) => room.reportError(ws, error));
	}

	room.broadcastState();
	room.sendPage(player);

	if (room.kind === 'daily' && room.phase === 'lobby' && !room.start) {
		await round.startDaily(room, player, ws);
	}
}

/** A closed tab. The player has a grace period to come back. */
export function disconnect(room: Room, player: Player, ws: WebSocket) {
	if (!player.connections.delete(ws) || player.connections.size > 0) return;
	// The browser asks again when it reconnects.
	player.watching = null;

	player.leaveTimer = setTimeout(() => {
		player.leaveTimer = null;
		drop(room, player).catch((error) => console.error(error));
	}, DISCONNECT_GRACE_MS);
	room.broadcastState();
}

/**
 * Leaving on purpose frees the player right away. The last one in a lobby gets the same
 * grace period as a closed tab, so the lobby does not close on a click elsewhere.
 */
export async function leave(room: Room, player: Player, ws: WebSocket) {
	const others = [...room.players.values()].some(
		(p) => p !== player && (p.connections.size > 0 || p.leaveTimer)
	);
	if (room.kind === 'lobby' && !others) return disconnect(room, player, ws);

	player.connections.delete(ws);
	if (player.connections.size > 0) return;

	if (player.leaveTimer) clearTimeout(player.leaveTimer);
	player.leaveTimer = null;
	await drop(room, player);
}

/** The host removes a player, along with their part in the current round. */
export async function kick(room: Room, host: Player, userId: number) {
	room.requireHost(host);
	const target = room.players.get(userId);
	if (room.kind !== 'lobby' || !target || target === host) return;

	room.kicked.add(userId);
	if (target.leaveTimer) clearTimeout(target.leaveTimer);
	target.leaveTimer = null;
	for (const ws of target.connections) {
		room.sendError(ws, 'kicked', 'You were kicked from this lobby');
		ws.close();
	}
	target.connections.clear();
	room.players.delete(userId);
	releaseUser(userId, room.id);
	for (const player of room.players.values()) {
		if (player.watching === userId) player.watching = null;
	}

	room.broadcastState();
	// The round, or the wait for the next one, may have been waiting on them.
	await round.endIfAllDone(room);
	await round.maybeNextRound(room);
}

function addPlayer(room: Room, user: WsTokenPayload): Player {
	const player: Player = {
		id: user.id,
		username: user.username,
		avatarUrl: user.avatarUrl,
		connections: new Set(),
		progress: null,
		ready: false,
		pathId: null,
		watching: null,
		busy: false,
		leaveTimer: null,
		chatTimes: []
	};
	room.players.set(user.id, player);
	room.hostId ??= user.id;
	return player;
}

async function drop(room: Room, player: Player) {
	if (player.connections.size > 0) return;
	releaseUser(player.id, room.id);

	// Mid-round, a lobby keeps the player and their progress, so they can come back.
	const keepInStandings = room.phase === 'playing' && room.kind === 'lobby';
	if (!keepInStandings) room.players.delete(player.id);
	if (room.hostId === player.id) room.hostId = nextHost(room);

	room.broadcastState();
	if (keepInStandings) await round.endIfAllDone(room);

	const abandoned = () =>
		[...room.players.values()].every((p) => !p.connections.size && !p.leaveTimer);
	if (abandoned()) {
		// Saves the round that was being played.
		await round.endRound(room);
		const chat = room.roundChat.splice(0);
		if (chat.length) await app.saveChat(room.lobbyId, chat);
		// Someone may have come back while it was saving.
		if (abandoned()) closeRoom(room);
		return;
	}
	// The one who left may have been the last one not ready.
	await round.maybeNextRound(room);
}

/** The longest-standing connected player. */
function nextHost(room: Room): number | null {
	const players = [...room.players.values()];
	return (players.find((p) => p.connections.size > 0) ?? players[0])?.id ?? null;
}
