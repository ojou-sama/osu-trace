import type { HistoryEntry } from './engine.ts';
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

/** A round's maps. Null is picked at random when the game starts. */
export type RoundPick = { startId: number | null; endId: number | null };

export const MAX_ROUNDS = 20;
const DEFAULT_ROUNDS = 5;

export type LobbySettings = {
	visibility: 'public' | 'private';
	rounds: RoundPick[];
	scoring: Scoring;
	/** Seconds each round lasts at most. */
	timeLimit: number;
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
	path: PathStep[] | null;
	/** The saved path, once the round has been stored. */
	pathId: number | null;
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
	/** Names of the maps chosen in the settings, by beatmapset ID. */
	mapNames: Record<number, string>;
	/** The current round, counting from 1, and how many the game has. 0 in the lobby. */
	round: number;
	roundCount: number;
	chat: ChatMessage[];
	/** Time left in a lobby round. Null outside one, and in the daily. */
	endsInMs: number | null;
};

export type LobbyPlayer = { id: number; username: string; avatarUrl: string; isHost: boolean };

export type LobbyInfo = {
	roomId: string;
	/** The host first. */
	players: LobbyPlayer[];
	phase: Phase;
	visibility: LobbySettings['visibility'];
	rounds: number;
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
	/** Watch another player's pages. Null stops. */
	| { t: 'spectate'; userId: number | null }
	| { t: 'transfer'; userId: number }
	/** Host only. The player cannot rejoin the lobby. */
	| { t: 'kick'; userId: number };

/** An unfinished daily, enough to carry on from where the player left. */
export type DailyRun = {
	path: PageKey[];
	stack: HistoryEntry[];
	startedAt: number;
};

/** The game server's request to keep an unfinished daily. */
export type SavedRun = { puzzleId: number; osuId: number; run: DailyRun };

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
	/** Null for dailies. */
	match: MatchInfo | null;
	chat: ChatLine[];
};

/** Where a lobby round belongs. The ids are made by the game server. */
export type MatchInfo = {
	lobbyId: string;
	code: string;
	matchId: string;
	/** Counting from 1. */
	round: number;
	roundCount: number;
	scoring: Scoring;
	timeLimit: number;
};

export type ChatLine = { osuId: number; text: string; at: number };

/** Chat sent after a lobby's last round, saved when it closes. */
export type LobbyChat = { lobbyId: string; chat: ChatLine[] };

export type SavedGame = {
	gameId: number;
	/** Each player's saved path, by osu! user ID. */
	pathIds: Record<number, number>;
};

/** A page on a path. `mapper` is set for beatmapsets. */
export type PathStep = { key: PageKey; label: string; mapper: string | null };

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
	/** The page the watched player is on. */
	| { t: 'spectate'; userId: number; view: PageView; moves: number }
	| { t: 'error'; code: string; message: string };

/** How long the others have after the first player finishes. */
export const FINISH_COUNTDOWN_MS = 60_000;
/** A player who uses this many moves without finishing does not finish. */
export const MAX_MOVES = 99;
export const MIN_TIME_LIMIT = 30;
export const MAX_TIME_LIMIT = 3600;
export const MAX_CHAT_LENGTH = 200;
export const CHAT_HISTORY = 100;
export const DEFAULT_SETTINGS: LobbySettings = {
	visibility: 'public',
	rounds: Array.from({ length: DEFAULT_ROUNDS }, () => ({ startId: null, endId: null })),
	scoring: 'clicks',
	timeLimit: 300,
	rulesets: ['osu']
};
