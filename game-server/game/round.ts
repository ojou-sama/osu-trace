// Starting, playing and ending a round.
import { randomUUID } from 'node:crypto';
import type { WebSocket } from 'ws';
import {
	addResults,
	arrive,
	checkBack,
	checkMove,
	currentPage,
	isDone,
	newProgress,
	showPage,
	swapPage
} from '#lib/shared/engine.ts';
import { beatmapsetKey, cardOf, parseKey, searchKey, type PageKey } from '#lib/shared/pages.ts';
import { FINISH_COUNTDOWN_MS, type MatchInfo } from '#lib/shared/protocol.ts';
import { app } from '../app-client.ts';
import type { Room } from '../room.ts';
import { planRounds, type RoundMaps } from './plan.ts';
import { releaseUser } from '../rooms.ts';
import { UserFacingError, type Player } from '../types.ts';

/** Starts the game, or the next round without waiting for everyone. */
export async function hostStart(room: Room, player: Player) {
	room.requireHost(player);
	if (room.kind === 'daily')
		throw new UserFacingError('bad_phase', 'The daily starts automatically');
	if (room.starting) return;
	if (room.phase === 'ended' && room.hasNextRound) return startNextRound(room);
	if (room.phase !== 'lobby') throw new UserFacingError('bad_phase', 'A round is already running');

	room.starting = true;
	try {
		const { rounds, rulesets } = room.settings;
		room.matchId = randomUUID();
		await beginRound(room, await planRounds(rounds, rulesets), 0);
	} finally {
		room.starting = false;
	}
}

/** Starts the next round once everyone still here is ready. */
export async function maybeNextRound(room: Room) {
	if (room.kind !== 'lobby' || room.phase !== 'ended' || !room.hasNextRound || room.starting)
		return;
	// Includes players who may still come back, but not those who left.
	const present = [...room.players.values()].filter((p) => p.connections.size || p.leaveTimer);
	if (!present.some((p) => p.connections.size) || !present.every((p) => p.ready)) return;

	await startNextRound(room);
}

async function startNextRound(room: Room) {
	room.starting = true;
	try {
		await beginRound(room, room.plan, room.roundIndex + 1);
	} catch (error) {
		// Readying up again, or the host, retries.
		for (const player of room.players.values()) player.ready = false;
		room.broadcastState();
		throw error;
	} finally {
		room.starting = false;
	}
}

export async function startDaily(room: Room, player: Player, ws: WebSocket) {
	if (room.starting) return;
	room.starting = true;
	try {
		await setUpDaily(room, player, ws);
	} finally {
		room.starting = false;
	}
}

async function setUpDaily(room: Room, player: Player, ws: WebSocket) {
	let puzzle;
	try {
		puzzle = await app.dailyPuzzle(player, room.id.slice(-10));
	} catch (error) {
		room.reportError(ws, error);
		// With nothing to play, free the player to join another game.
		if (error instanceof UserFacingError && error.code !== 'upstream') {
			releaseUser(player.id, room.id);
		}
		return;
	}

	room.dailyPuzzleId = puzzle.puzzleId;
	room.dailyRun = puzzle.run;
	await beginRound(room, [{ startId: puzzle.startId, endId: puzzle.endId }], 0).catch((error) =>
		room.reportError(ws, error)
	);
}

/** Saves an unfinished daily, so leaving or a server restart does not lose it. */
function keepRun(room: Room, player: Player) {
	const { dailyPuzzleId: puzzleId } = room;
	const progress = player.progress;
	if (room.kind !== 'daily' || puzzleId === null || !progress || isDone(progress)) return;

	const { path, stack, startedAt } = progress;
	// Copied now, since the player may move again before this is sent.
	const run = structuredClone({ path, stack, startedAt });
	room.saving = room.saving
		.then(() => app.saveRun({ puzzleId, osuId: player.id, run }))
		.catch((error) => console.error(error));
}

async function beginRound(room: Room, plan: RoundMaps[], index: number) {
	const { startId, endId } = plan[index];
	const [startView, endView] = await Promise.all([
		app.page(beatmapsetKey(startId)),
		app.page(beatmapsetKey(endId))
	]);
	if (startView.type !== 'beatmapset' || endView.type !== 'beatmapset') {
		throw new UserFacingError('bad_settings', 'Start and end must be beatmapsets');
	}

	room.views = new Map([
		[startView.key, startView],
		[endView.key, endView]
	]);
	room.plan = plan;
	room.roundIndex = index;
	room.start = cardOf(startView);
	room.end = cardOf(endView);
	room.endId = endId;
	room.startedAt = room.dailyRun?.startedAt ?? Date.now();

	for (const player of room.players.values()) {
		// Players who left during the last round are no longer in the room.
		const left = !player.connections.size && !player.leaveTimer;
		if (left && room.kind === 'lobby') room.players.delete(player.id);
		player.progress = null;
		player.pathId = null;
		player.watching = null;
	}
	room.phase = 'playing';

	for (const player of room.players.values()) {
		player.ready = false;
		if (player.connections.size === 0 && room.kind !== 'lobby') continue;
		await beginPlayer(room, player);
	}

	if (room.kind === 'lobby') cutOffIn(room, room.settings.timeLimit * 1000);
	room.broadcastState();
	for (const player of room.players.values()) room.sendPage(player);
}

/** Puts a player on the start page, or back where they left an unfinished daily. */
export async function beginPlayer(room: Room, player: Player) {
	if (!room.start) return;
	const progress = { ...newProgress(room.start.key), ...room.dailyRun };
	showPage(progress, await room.getView(currentPage(progress).key));
	player.progress = progress;
	// From here on leaving does not restart the daily.
	keepRun(room, player);
}

export async function move(room: Room, player: Player, how: 'move' | 'back', key?: PageKey) {
	const progress = player.progress;
	if (room.phase !== 'playing' || !progress || room.endId === null || player.busy) return;

	const check = how === 'back' ? checkBack(progress) : checkMove(progress, key ?? '');
	if (!check.ok) throw new UserFacingError('illegal_move', check.reason);

	player.busy = true;
	try {
		arrive(progress, check.key, await room.getView(check.key), how, room.endId);
	} finally {
		player.busy = false;
	}

	if (room.kind === 'lobby' && progress.finishedAt !== null) {
		cutOffIn(room, FINISH_COUNTDOWN_MS);
	}
	keepRun(room, player);

	room.sendPage(player);
	room.broadcastState();
	await endIfAllDone(room);
}

/** Ends the round after `ms`, unless it already ends sooner. */
function cutOffIn(room: Room, ms: number) {
	const endsAt = Date.now() + ms;
	if (room.endsAt !== null && room.endsAt <= endsAt) return;

	room.stopCountdown();
	room.endsAt = endsAt;
	room.endTimer = setTimeout(() => {
		endRound(room).catch((error) => console.error(error));
	}, ms);
}

/** "Load more" on a search page. */
export async function loadMore(room: Room, player: Player) {
	const progress = player.progress;
	if (room.phase !== 'playing' || !progress || isDone(progress) || player.busy) return;

	const page = currentPage(progress);
	const base = room.views.get(page.key);
	if (base?.type !== 'search') return;

	const cursor = page.extra ? page.extra.cursor : base.cursor;
	if (!cursor) throw new UserFacingError('no_more', 'There are no more results');

	player.busy = true;
	try {
		addResults(progress, base, await app.searchMore(base.key, cursor));
	} finally {
		player.busy = false;
	}

	keepRun(room, player);
	room.sendPage(player);
	room.broadcastState();
	// Loading more may have used the player's last move.
	await endIfAllDone(room);
}

/** The exact match toggle on a search page. Not a move. */
export async function setExact(room: Room, player: Player, exact: boolean) {
	const progress = player.progress;
	if (room.phase !== 'playing' || !progress || isDone(progress) || player.busy) return;

	const current = currentPage(progress).key;
	const page = parseKey(current);
	if (page?.type !== 'search' || page.field === 'words') return;
	const key = searchKey(page.field, page.query, exact === true);
	if (key === current) return;

	player.busy = true;
	try {
		swapPage(progress, await room.getView(key));
	} finally {
		player.busy = false;
	}

	keepRun(room, player);
	room.sendPage(player);
}

export async function giveUp(room: Room, player: Player) {
	if (room.phase !== 'playing' || !player.progress || isDone(player.progress)) return;
	player.progress.gaveUp = true;
	room.broadcastState();
	await endIfAllDone(room);
}

export async function forceEnd(room: Room, player: Player) {
	room.requireHost(player);
	await endRound(room);
}

/** Ends the round once everyone still here is done. Those away can come back until then. */
export async function endIfAllDone(room: Room) {
	if (room.phase !== 'playing') return;
	const active = [...room.players.values()].filter(
		(p) => p.progress && (p.connections.size > 0 || p.leaveTimer)
	);
	if (active.length > 0 && active.every((p) => p.progress && isDone(p.progress)))
		await endRound(room);
}

/** Where the current round is saved. Null for the daily. */
function matchOf(room: Room): MatchInfo | null {
	if (room.kind !== 'lobby') return null;
	return {
		lobbyId: room.lobbyId,
		code: room.id.replace('lobby-', ''),
		matchId: room.matchId,
		round: room.roundIndex + 1,
		roundCount: room.plan.length,
		scoring: room.settings.scoring,
		timeLimit: room.settings.timeLimit
	};
}

export async function endRound(room: Room) {
	if (room.phase !== 'playing' || room.endId === null || !room.start) return;

	for (const player of room.players.values()) {
		if (player.progress && !isDone(player.progress)) player.progress.gaveUp = true;
		player.watching = null;
	}
	room.phase = 'ended';
	room.stopCountdown();
	room.broadcastState();

	const players = [...room.players.values()].flatMap(({ id, username, avatarUrl, progress }) =>
		progress ? [{ id, username, avatarUrl, progress }] : []
	);
	// Taken before saving, so messages sent meanwhile go to the next round.
	const chat = room.roundChat;
	room.roundChat = [];
	if (players.length > 0) {
		const { startedAt } = room;
		// So a run still being saved cannot outlive the result.
		await room.saving;
		const saved = await app.finishRound({
			kind: room.kind,
			startId: Number(room.start.id),
			endId: room.endId,
			startedAt: room.startedAt,
			dailyPuzzleId: room.dailyPuzzleId,
			match: matchOf(room),
			players,
			chat
		});
		// Unless another round has begun meanwhile, players can now favorite their paths.
		if (saved && room.phase === 'ended' && room.startedAt === startedAt) {
			for (const player of room.players.values()) {
				player.pathId = saved.pathIds[player.id] ?? null;
			}
			room.broadcastState();
		}
	}

	// A daily is over after one round.
	if (room.kind !== 'lobby') {
		for (const player of room.players.values()) releaseUser(player.id, room.id);
	}
}
