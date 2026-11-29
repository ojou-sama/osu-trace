// All rooms, and which one each user is in.
import type { LobbyInfo } from '#lib/shared/protocol.ts';
import { randomInt } from 'node:crypto';
import { Room } from './room.ts';
import { kindOf } from './types.ts';

const rooms = new Map<string, Room>();
/** A user can be in one game at a time. */
const occupancy = new Map<number, string>();

/** How long a new lobby waits for its first player. */
const UNUSED_LOBBY_MS = 60_000;
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

export const findRoom = (id: string) => rooms.get(id);

/** A new, empty lobby under an unused four letter code. */
export function createLobby(): string {
	let code: string;
	let id: string;
	do {
		code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
		id = `lobby-${code}`;
	} while (rooms.has(id));

	const room = new Room(id, 'lobby');
	rooms.set(id, room);
	setTimeout(() => {
		if (room.players.size === 0) closeRoom(room);
	}, UNUSED_LOBBY_MS);
	return code;
}

/** The existing room, or a new one that is not saved until `keepRoom`. For dailies. */
export const openRoom = (id: string) => rooms.get(id) ?? new Room(id, kindOf(id)!);

export const keepRoom = (room: Room) => rooms.set(room.id, room);

export function closeRoom(room: Room) {
	room.stopCountdown();
	if (rooms.get(room.id) === room) rooms.delete(room.id);
}

/** Marks the user as in this room. False if they are connected to another one. */
export function claimRoom(userId: number, roomId: string): boolean {
	const current = occupancy.get(userId);
	if (current && current !== roomId) {
		if (rooms.get(current)?.players.get(userId)?.connections.size) return false;
	}
	occupancy.set(userId, roomId);
	return true;
}

/** Frees the user to join another game. */
export function releaseUser(userId: number, roomId: string) {
	if (occupancy.get(userId) === roomId) occupancy.delete(userId);
}

export function publicLobbies(): LobbyInfo[] {
	return [...rooms.values()]
		.filter(
			(room) =>
				room.kind === 'lobby' && room.settings.visibility === 'public' && room.players.size > 0
		)
		.map((room) => ({
			roomId: room.id,
			players: [...room.players.values()]
				// Not those who left during a round.
				.filter((player) => player.connections.size || player.leaveTimer)
				.map(({ id, username, avatarUrl }) => ({
					id,
					username,
					avatarUrl,
					isHost: id === room.hostId
				}))
				.sort((a, b) => Number(b.isHost) - Number(a.isHost)),
			phase: room.phase,
			visibility: room.settings.visibility,
			rounds: room.settings.rounds.length
		}));
}
