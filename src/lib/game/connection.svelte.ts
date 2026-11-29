// The browser's connection to a game room.
import ReconnectingWebSocket from 'partysocket/ws';
import type { PageKey, PageView } from '#lib/shared/pages.ts';
import {
	CHAT_HISTORY,
	type ClientMessage,
	type RoomState,
	type ServerMessage
} from '#lib/shared/protocol.ts';

export type GameError = { code: string; message: string };

/** Errors after which the room is unusable for this user. */
const FATAL_CODES = new Set([
	'already_in_game',
	'already_played',
	'no_puzzle',
	'unauthorized',
	'room_full',
	'forbidden',
	'bad_room',
	'no_room',
	'kicked'
]);

/** Asked for on every connect, since tokens expire. Throwing makes the socket try again. */
async function fetchToken(): Promise<string> {
	const res = await fetch('/api/game-token');
	// Logged out: the game server refuses the empty token and the player is told to log in.
	if (res.status === 401) return '';
	if (!res.ok) throw new Error('Could not get a game token');
	return ((await res.json()) as { token: string }).token;
}

export class GameConnection {
	room = $state<RoomState | null>(null);
	view = $state<PageView | null>(null);
	moves = $state(0);
	canBack = $state(false);
	loadingMore = $state(false);
	/** On this browser's clock. */
	roundStartedAt = $state(0);
	/** When the countdown ends, on this browser's clock. */
	roundEndsAt = $state<number | null>(null);
	path = $state<PageKey[]>([]);
	error = $state<GameError | null>(null);
	fatal = $state<GameError | null>(null);
	connected = $state(false);
	/** The player being spectated, and their page once it has arrived. */
	watchingId = $state<number | null>(null);
	watched = $state<{ view: PageView; moves: number } | null>(null);

	#socket: ReconnectingWebSocket;
	/** Visited pages, so Back shows at once. Entries can be missing after a reconnect. */
	#history: (PageView | undefined)[] = [];

	constructor(options: { url: string; room: string }) {
		const address = `${options.url.replace(/^http/, 'ws')}/ws/${options.room}`;
		this.#socket = new ReconnectingWebSocket(async () => {
			const token = await fetchToken();
			return `${address}?token=${encodeURIComponent(token)}`;
		});

		this.#socket.addEventListener('open', () => {
			this.connected = true;
			if (this.watchingId !== null) this.send({ t: 'spectate', userId: this.watchingId });
		});
		this.#socket.addEventListener('close', () => (this.connected = false));
		this.#socket.addEventListener('message', (event) => this.#onMessage(event.data));
	}

	#onMessage(data: unknown) {
		if (typeof data !== 'string') return;

		let message: ServerMessage;
		try {
			message = JSON.parse(data) as ServerMessage;
		} catch {
			return;
		}

		if (message.t === 'state') {
			this.room = message.room;
			const watchedGone = !message.room.players.some((p) => p.id === this.watchingId);
			if (message.room.phase !== 'playing' || watchedGone) this.#clearWatched();
			const { endsInMs } = message.room;
			this.roundEndsAt = endsInMs === null ? null : Date.now() + endsInMs;
			if (message.room.phase === 'lobby') {
				this.view = null;
				this.#history = [];
				this.moves = 0;
				this.path = [];
			}
		} else if (message.t === 'page') {
			this.view = message.view;
			this.moves = message.moves;
			this.#history.length = message.depth - 1;
			this.#history.push(message.view);
			this.canBack = message.depth > 1;
			this.loadingMore = false;
			this.roundStartedAt = Date.now() - message.elapsedMs;
			this.path = message.path;
			this.error = null;
		} else if (message.t === 'spectate') {
			// Ignores a page still on its way from someone no longer watched.
			if (message.userId === this.watchingId) {
				this.watched = { view: message.view, moves: message.moves };
			}
		} else if (message.t === 'chat') {
			if (this.room) this.room.chat = [...this.room.chat, message.message].slice(-CHAT_HISTORY);
		} else if (message.t === 'error') {
			const error = { code: message.code, message: message.message };
			this.loadingMore = false;
			if (FATAL_CODES.has(message.code)) {
				this.fatal = error;
				this.#socket.close();
			} else {
				this.error = error;
			}
		}
	}

	send(message: ClientMessage) {
		this.#socket.send(JSON.stringify(message));
	}

	move = (key: PageKey) => this.send({ t: 'move', key });
	back = () => {
		const previous = this.#history[this.#history.length - 2];
		if (previous) {
			this.#history.pop();
			this.view = previous;
			this.canBack = this.#history.length > 1;
		}
		this.send({ t: 'back' });
	};
	more = () => {
		this.loadingMore = true;
		this.send({ t: 'more' });
	};

	setExact = (exact: boolean) => this.send({ t: 'exact', exact });

	spectate = (userId: number | null) => {
		this.#clearWatched();
		this.watchingId = userId;
		this.send({ t: 'spectate', userId });
	};

	#clearWatched() {
		this.watchingId = null;
		this.watched = null;
	}

	/** Leaves because the player stopped using the page. */
	leaveIdle(message: string) {
		this.leave();
		this.fatal = { code: 'idle', message };
	}

	/** Leaves the room for good. */
	leave() {
		if (this.connected) this.send({ t: 'leave' });
		this.#socket.close();
	}
}
