// One lobby or daily game.
import type { WebSocket } from 'ws';
import { currentPage } from '#lib/shared/engine.ts';
import {
	beatmapsetKey,
	labelOf,
	mapperOf,
	type BeatmapsetCard,
	type PageKey,
	type PageView
} from '#lib/shared/pages.ts';
import {
	DEFAULT_SETTINGS,
	type ChatMessage,
	type LobbySettings,
	type Phase,
	type RoomKind,
	type ServerMessage
} from '#lib/shared/protocol.ts';
import { app } from './app-client.ts';
import { buildPageMessage, buildRoomState } from './game/view.ts';
import { UserFacingError, type Player } from './types.ts';

export class Room {
	readonly id: string;
	readonly kind: RoomKind;

	phase: Phase = 'lobby';
	hostId: number | null = null;
	settings: LobbySettings = { ...DEFAULT_SETTINGS };
	/** In join order. */
	players = new Map<number, Player>();
	start: BeatmapsetCard | null = null;
	end: BeatmapsetCard | null = null;
	endId: number | null = null;
	startedAt = 0;
	/** Set once someone has finished: when the round is cut off. */
	endsAt: number | null = null;
	endTimer: ReturnType<typeof setTimeout> | null = null;
	dailyPuzzleId: number | null = null;
	/** True while a round is being set up. */
	starting = false;
	chat: ChatMessage[] = [];
	roundChat: ChatMessage[] = [];
	chatSeq = 0;
	/** Pages loaded for the current round. */
	views = new Map<PageKey, PageView>();

	constructor(id: string, kind: RoomKind) {
		this.id = id;
		this.kind = kind;
	}

	requireHost(player: Player) {
		if (this.hostId !== player.id)
			throw new UserFacingError('not_host', 'Only the host can do that');
	}

	stopCountdown() {
		if (this.endTimer) clearTimeout(this.endTimer);
		this.endTimer = null;
		this.endsAt = null;
	}

	/** Loads a page once per round and shares it between players. */
	async getView(key: PageKey): Promise<PageView> {
		const known = this.views.get(key);
		if (known) return known;

		const view = await app.page(key);
		this.views.set(key, view);
		return view;
	}

	broadcastState() {
		const nameOf = (key: PageKey) => labelOf(this.views.get(key));
		const chosenName = (id: number | null) => (id === null ? null : nameOf(beatmapsetKey(id)));

		this.broadcast({
			t: 'state',
			room: buildRoomState(
				{
					id: this.id,
					kind: this.kind,
					phase: this.phase,
					hostId: this.hostId,
					settings: this.settings,
					players: [...this.players.values()],
					start: this.start,
					end: this.end,
					startName: chosenName(this.settings.startId),
					endName: chosenName(this.settings.endId),
					chat: this.chat,
					endsInMs: this.endsAt === null ? null : Math.max(0, this.endsAt - Date.now())
				},
				(key) => ({ label: nameOf(key), mapper: mapperOf(this.views.get(key)) })
			)
		});
	}

	broadcast(message: ServerMessage) {
		for (const player of this.players.values()) this.send(player, message);
	}

	/** Sends to every tab the player has open. */
	send(player: Player, message: ServerMessage) {
		const data = JSON.stringify(message);
		for (const ws of player.connections) ws.send(data);
	}

	sendPage(player: Player) {
		if (this.phase === 'lobby' || !player.progress) return;
		const base = this.views.get(currentPage(player.progress).key);
		if (base) this.send(player, buildPageMessage(player.progress, base));
	}

	sendError(ws: WebSocket, code: string, message: string) {
		ws.send(JSON.stringify({ t: 'error', code, message } satisfies ServerMessage));
	}

	reportError(ws: WebSocket, error: unknown) {
		if (error instanceof UserFacingError) return this.sendError(ws, error.code, error.message);
		console.error(error);
		this.sendError(ws, 'internal', 'Something went wrong');
	}
}
