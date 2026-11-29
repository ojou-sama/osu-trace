import type { WebSocket } from 'ws';
import type { PlayerProgress } from '#lib/shared/engine.ts';
import type { RoomKind } from '#lib/shared/protocol.ts';

export type Player = {
	id: number;
	username: string;
	avatarUrl: string;
	/** Open browser tabs. */
	connections: Set<WebSocket>;
	progress: PlayerProgress | null;
	ready: boolean;
	/** Id of the saved path of the round just played. */
	pathId: number | null;
	/** The player being spectated. */
	watching: number | null;
	/** True while a move is loading. */
	busy: boolean;
	/** Set while the player is away and may still come back. */
	leaveTimer: ReturnType<typeof setTimeout> | null;
	chatTimes: number[];
};

/** An error whose message is shown to the player. */
export class UserFacingError extends Error {
	readonly code: string;

	constructor(code: string, message: string) {
		super(message);
		this.code = code;
	}
}

export const DISCONNECT_GRACE_MS = 15_000;
export const MAX_LOBBY_PLAYERS = 16;

/** Room ids are `daily-<userId>-<date>` or `lobby-<code>`. */
export function kindOf(roomId: string): RoomKind | null {
	if (/^daily-\d+-\d{4}-\d{2}-\d{2}$/.test(roomId)) return 'daily';
	if (/^lobby-[a-z]{4}$/.test(roomId)) return 'lobby';
	return null;
}
