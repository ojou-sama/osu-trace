// Calls to SvelteKit's /api/internal/*.
import { moveCount, finishTime, type PlayerProgress } from '#lib/shared/engine.ts';
import type { PageKey, PageView, SearchPage } from '#lib/shared/pages.ts';
import type {
	ChatMessage,
	DailyRun,
	FinishedGame,
	LobbyChat,
	MatchInfo,
	RoomKind,
	Ruleset,
	SavedGame,
	SavedRun
} from '#lib/shared/protocol.ts';
import { config } from './config.ts';
import { UserFacingError, type Player } from './types.ts';

type RandomPair = { startId: number; endId: number };
type DailyPuzzle = { puzzleId: number; startId: number; endId: number; run: DailyRun | null };

export type FinishedRound = {
	kind: RoomKind;
	startId: number;
	endId: number;
	startedAt: number;
	dailyPuzzleId: number | null;
	match: MatchInfo | null;
	players: (Pick<Player, 'id' | 'username' | 'avatarUrl'> & { progress: PlayerProgress })[];
	chat: ChatMessage[];
};

function request(path: string, init: RequestInit = {}): Promise<Response> {
	const headers = new Headers(init.headers);
	headers.set('x-game-secret', config.gameSecret);
	if (init.body) headers.set('content-type', 'application/json');
	return fetch(new URL(path, config.appUrl), { ...init, headers });
}

const chatLines = (chat: ChatMessage[]) =>
	chat.map((m) => ({ osuId: m.userId, text: m.text, at: m.at }));

export const app = {
	async pickRandom(rulesets: Ruleset[]): Promise<RandomPair> {
		const res = await request(`/api/internal/random?rulesets=${rulesets.join(',')}`);
		if (!res.ok) throw new UserFacingError('upstream', 'Could not pick random maps, try again');
		return res.json();
	},

	async page(key: PageKey): Promise<PageView> {
		const res = await request(`/api/internal/page?key=${encodeURIComponent(key)}`);
		if (res.status === 404) throw new UserFacingError('not_found', 'That page does not exist');
		if (!res.ok) throw new UserFacingError('upstream', 'Could not load that page, try again');
		return res.json();
	},

	async searchMore(key: PageKey, cursor: string): Promise<SearchPage> {
		const params = new URLSearchParams({ key, cursor });
		const res = await request(`/api/internal/search?${params}`);
		if (!res.ok) throw new UserFacingError('upstream', 'Could not load more results, try again');
		return res.json();
	},

	/** That day's puzzle, if the player has not finished it. */
	async dailyPuzzle(player: Player, date: string): Promise<DailyPuzzle> {
		const res = await request(`/api/internal/daily?osuId=${player.id}&date=${date}`);
		if (res.status === 409)
			throw new UserFacingError('already_played', 'You already played this daily');
		if (res.status === 404)
			throw new UserFacingError('no_puzzle', 'There is no daily puzzle for that day');
		if (!res.ok) throw new UserFacingError('upstream', 'Could not start the daily, try again');
		return res.json();
	},

	/** Keeps an unfinished daily. A failure is only logged. */
	async saveRun(saved: SavedRun): Promise<void> {
		const res = await request('/api/internal/daily', {
			method: 'PUT',
			body: JSON.stringify(saved)
		}).catch(() => null);
		if (!res?.ok) console.error('Could not persist daily run', res?.status);
	},

	/** Saves a finished round. A failure is only logged. */
	async finishRound(round: FinishedRound): Promise<SavedGame | null> {
		const game: FinishedGame = {
			kind: round.kind,
			startId: round.startId,
			endId: round.endId,
			startedAt: round.startedAt,
			endedAt: Date.now(),
			dailyPuzzleId: round.dailyPuzzleId,
			players: round.players.map(({ id, username, avatarUrl, progress }) => ({
				osuId: id,
				username,
				avatarUrl,
				moves: moveCount(progress),
				durationMs: finishTime(progress),
				path: progress.path,
				finished: progress.finishedAt !== null
			})),
			match: round.match,
			chat: chatLines(round.chat)
		};
		const res = await request('/api/internal/game/finish', {
			method: 'POST',
			body: JSON.stringify(game)
		}).catch(() => null);

		if (res?.ok) return res.json();
		console.error('Could not persist game', res?.status);
		return null;
	},

	/** Saves chat left over when a lobby closes. A failure is only logged. */
	async saveChat(lobbyId: string, chat: ChatMessage[]): Promise<void> {
		const body: LobbyChat = { lobbyId, chat: chatLines(chat) };
		const res = await request('/api/internal/game/chat', {
			method: 'POST',
			body: JSON.stringify(body)
		}).catch(() => null);
		if (!res?.ok) console.error('Could not persist chat', res?.status);
	}
};
