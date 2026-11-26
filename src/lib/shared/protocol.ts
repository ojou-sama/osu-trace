import type { BeatmapsetCard, PageKey, PageView } from './pages.ts';

export type RoomKind = 'daily' | 'lobby';
export type Phase = 'lobby' | 'playing' | 'ended';
export type PlayerStatus = 'waiting' | 'playing' | 'finished' | 'gaveup';

export const RULESETS = [
	{ id: 'osu', label: 'Standard' },
	{ id: 'taiko', label: 'Taiko' },
	{ id: 'fruits', label: 'Catch' },
	{ id: 'mania', label: 'Mania' }
] as const;
export type Ruleset = (typeof RULESETS)[number]['id'];

/** The known rulesets in `value`, or null if there are none. */
export function parseRulesets(value: unknown): Ruleset[] | null {
	if (!Array.isArray(value)) return null;
	const picked = RULESETS.map((r) => r.id).filter((id) => value.includes(id));
	return picked.length > 0 ? picked : null;
}

export type Scoring = 'clicks' | 'time';

export type LobbySettings = {
	visibility: 'public' | 'private';
	mode: 'random' | 'fixed';
	startId: number | null;
	endId: number | null;
	scoring: Scoring;
	/** Modes that random maps are picked from. */
	rulesets: Ruleset[];
};

export type PlayerState = {
	id: number;
	username: string;
	avatarUrl: string;
	connected: boolean;
	status: PlayerStatus;
	ready: boolean;
	moves: number;
	timeMs: number | null;
	/** Set once the round has ended. */
	/** `mapper` is set for beatmapsets. */
	path: { key: PageKey; label: string; mapper: string | null }[] | null;
};

export type ChatMessage = {
	id: number;
	userId: number;
	username: string;
	text: string;
	at: number;
};

export type RoomState = {
	id: string;
	kind: RoomKind;
	phase: Phase;
	hostId: number | null;
	settings: LobbySettings;
	players: PlayerState[];
	start: BeatmapsetCard | null;
	end: BeatmapsetCard | null;
	/** Names of the maps chosen in the settings. */
	startName: string | null;
	endName: string | null;
	chat: ChatMessage[];
	/** Time left once someone has finished. Null until then. */
	endsInMs: number | null;
};

export type LobbyInfo = {
	roomId: string;
	hostName: string;
	players: number;
	phase: Phase;
	visibility: LobbySettings['visibility'];
	mode: LobbySettings['mode'];
};

export type ClientMessage =
	| { t: 'configure'; settings: Partial<LobbySettings> }
	| { t: 'start' }
	| { t: 'ready'; ready: boolean }
	| { t: 'move'; key: PageKey }
	| { t: 'back' }
	| { t: 'more' }
	| { t: 'exact'; exact: boolean }
	| { t: 'giveup' }
	| { t: 'chat'; text: string }
	| { t: 'end' }
	| { t: 'lobby' }
	| { t: 'leave' }
	| { t: 'transfer'; userId: number };

/** What the game server saves when a round ends. */
export type FinishedGame = {
	kind: RoomKind;
	startId: number;
	endId: number;
	startedAt: number;
	endedAt: number;
	dailyPuzzleId: number | null;
	players: {
		osuId: number;
		username: string;
		avatarUrl: string;
		moves: number;
		durationMs: number | null;
		path: PageKey[];
		finished: boolean;
	}[];
	chat: { osuId: number; text: string; at: number }[];
};

export type ServerMessage =
	| { t: 'state'; room: RoomState }
	| {
			t: 'page';
			view: PageView;
			moves: number;
			path: PageKey[];
			elapsedMs: number;
			depth: number;
	  }
	| { t: 'chat'; message: ChatMessage }
	| { t: 'error'; code: string; message: string };

/** How long the others have after the first player finishes. */
export const FINISH_COUNTDOWN_MS = 60_000;
export const MAX_CHAT_LENGTH = 200;
export const CHAT_HISTORY = 100;
export const DEFAULT_SETTINGS: LobbySettings = {
	visibility: 'private',
	mode: 'random',
	startId: null,
	endId: null,
	scoring: 'clicks',
	rulesets: ['osu']
};
