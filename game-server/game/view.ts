// What players are sent.
import {
	currentPage,
	finishTime,
	moveCount,
	sortStandings,
	type PlayerProgress
} from '#lib/shared/engine.ts';
import type { PageKey, PageView } from '#lib/shared/pages.ts';
import type { PlayerState, PlayerStatus, RoomState, ServerMessage } from '#lib/shared/protocol.ts';
import type { Player } from '../types.ts';

function statusOf(player: Player): PlayerStatus {
	if (!player.progress) return 'waiting';
	if (player.progress.finishedAt !== null) return 'finished';
	if (player.progress.gaveUp) return 'gaveup';
	return 'playing';
}

type RoomSnapshot = Omit<RoomState, 'players'> & { players: Player[] };

export function buildRoomState(
	room: RoomSnapshot,
	describe: (key: PageKey) => { label: string; mapper: string | null }
): RoomState {
	const revealPaths = room.phase === 'ended';

	const players: PlayerState[] = room.players.map((player) => ({
		id: player.id,
		username: player.username,
		avatarUrl: player.avatarUrl,
		connected: player.connections.size > 0,
		status: statusOf(player),
		ready: player.ready,
		moves: player.progress ? moveCount(player.progress) : 0,
		timeMs: player.progress ? finishTime(player.progress) : null,
		path:
			revealPaths && player.progress
				? player.progress.path.map((key) => ({ key, ...describe(key) }))
				: null,
		pathId: revealPaths ? player.pathId : null
	}));

	return {
		...room,
		players: revealPaths ? sortStandings(players, room.settings.scoring) : players
	};
}

/** The current page, including results added with "Load more". */
export function buildPageMessage(
	progress: PlayerProgress,
	base: PageView
): Extract<ServerMessage, { t: 'page' }> {
	const extra = currentPage(progress).extra;
	const view: PageView =
		base.type === 'search' && extra
			? { ...base, results: [...base.results, ...extra.results], cursor: extra.cursor }
			: base;

	return {
		t: 'page',
		view,
		moves: moveCount(progress),
		path: progress.path,
		elapsedMs: (progress.finishedAt ?? Date.now()) - progress.startedAt,
		depth: progress.stack.length
	};
}
