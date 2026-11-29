// One lobby or daily game.
import { randomUUID } from 'node:crypto';
import type { WebSocket } from 'ws';
import { currentPage } from '#lib/shared/engine.ts';
import {
	labelOf,
	mapperOf,
	type BeatmapsetCard,
	type PageKey,
	type PageView
} from '#lib/shared/pages.ts';
import {
	DEFAULT_SETTINGS,
	type ChatMessage,
	type DailyRun,
	type LobbySettings,
	type Phase,
	type RoomKind,
	type ServerMessage
} from '#lib/shared/protocol.ts';
import { app } from './app-client.ts';
import type { RoundMaps } from './game/plan.ts';
import { buildPageMessage, buildRoomState } from './game/view.ts';
import { UserFacingError, type Player } from './types.ts';

export class Room {
	readonly id: string;
	readonly kind: RoomKind;
	/** The database id of this lobby. Codes get reused, so they cannot be it. */
	readonly lobbyId = randomUUID();
	/** Changes each time the host starts a game. */
	matchId = '';

	phase: Phase = 'lobby';
	hostId: number | null = null;
	settings: LobbySettings = { ...DEFAULT_SETTINGS };
	/** In join order. */
	players = new Map<number, Player>();
	/** Users the host removed, who cannot rejoin. */
	kicked = new Set<number>();
	/** Every round of the running game. */
	plan: RoundMaps[] = [];
	roundIndex = 0;
	/** Names of maps chosen in the settings. */
	mapNames = new Map<number, string>();
	start: BeatmapsetCard | null = null;
	end: BeatmapsetCard | null = null;
	endId: number | null = null;
	startedAt = 0;
	/** When the round is cut off. Null in the daily. */
	endsAt: number | null = null;
	endTimer: ReturnType<typeof setTimeout> | null = null;
	dailyPuzzleId: number | null = null;
	/** Where an unfinished daily was left. */
	dailyRun: DailyRun | null = null;
	/** Saves of the daily run, one after another so an older one cannot land last. */
	saving: Promise<void> = Promise.resolve();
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

	get hasNextRound() {
		return this.roundIndex + 1 < this.plan.length;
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
					mapNames: Object.fromEntries(this.mapNames),
					round: this.phase === 'lobby' ? 0 : this.roundIndex + 1,
					roundCount: this.plan.length,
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
		if (!base) return;

		this.send(player, buildPageMessage(player.progress, base));
		for (const watcher of this.players.values()) {
			if (watcher.watching === player.id) this.sendWatched(watcher);
		}
	}

	/** The page of the player being spectated. */
	sendWatched(watcher: Player) {
		const target = watcher.watching === null ? null : this.players.get(watcher.watching);
		if (!target?.progress) return;
		const base = this.views.get(currentPage(target.progress).key);
		if (!base) return;

		const { view, moves } = buildPageMessage(target.progress, base);
		this.send(watcher, { t: 'spectate', userId: target.id, view, moves });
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
