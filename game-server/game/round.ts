// Starting, playing and ending a round.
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
import { FINISH_COUNTDOWN_MS } from '#lib/shared/protocol.ts';
import { app } from '../app-client.ts';
import type { Room } from '../room.ts';
import { releaseUser } from '../rooms.ts';
import { UserFacingError, type Player } from '../types.ts';

export async function hostStart(room: Room, player: Player) {
	room.requireHost(player);
	if (room.kind === 'daily')
		throw new UserFacingError('bad_phase', 'The daily starts automatically');
	if (room.phase !== 'lobby') throw new UserFacingError('bad_phase', 'A round is already running');
	if (room.starting) return;

	room.starting = true;
	try {
		const { startId, endId } = await pickMaps(room);
		await beginRound(room, startId, endId);
	} finally {
		room.starting = false;
	}
}

async function pickMaps(room: Room): Promise<{ startId: number; endId: number }> {
	const { mode, startId, endId, rulesets } = room.settings;
	if (mode === 'random') return app.pickRandom(rulesets);

	if (!startId || !endId) {
		throw new UserFacingError('bad_settings', 'Enter a start and an end beatmapset ID');
	}
	if (startId === endId) {
		throw new UserFacingError('bad_settings', 'Start and end must be different');
	}
	return { startId, endId };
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
		puzzle = await app.dailyPuzzle(player);
	} catch (error) {
		room.reportError(ws, error);
		// With nothing to play, free the player to join another game.
		if (error instanceof UserFacingError && error.code !== 'upstream') {
			releaseUser(player.id, room.id);
		}
		return;
	}

	room.dailyPuzzleId = puzzle.puzzleId;
	await beginRound(room, puzzle.startId, puzzle.endId).catch((error) =>
		room.reportError(ws, error)
	);
}

async function beginRound(room: Room, startId: number, endId: number) {
	room.views.clear();
	const [startView, endView] = await Promise.all([
		room.getView(beatmapsetKey(startId)),
		room.getView(beatmapsetKey(endId))
	]);
	if (startView.type !== 'beatmapset' || endView.type !== 'beatmapset') {
		throw new UserFacingError('bad_settings', 'Start and end must be beatmapsets');
	}

	room.start = cardOf(startView);
	room.end = cardOf(endView);
	room.endId = endId;
	room.startedAt = Date.now();
	room.phase = 'playing';

	for (const player of room.players.values()) {
		player.ready = false;
		if (player.connections.size === 0 && room.kind !== 'lobby') continue;
		await beginPlayer(room, player);
	}

	room.broadcastState();
	for (const player of room.players.values()) room.sendPage(player);
}

/** Puts a player on the start page. */
export async function beginPlayer(room: Room, player: Player) {
	if (!room.start) return;
	const view = await room.getView(room.start.key);
	player.progress = newProgress(room.start.key);
	showPage(player.progress, view);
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

	if (room.kind === 'lobby' && progress.finishedAt !== null) startCountdown(room);

	room.sendPage(player);
	room.broadcastState();
	await endIfAllDone(room);
}

function startCountdown(room: Room) {
	if (room.endTimer) return;
	room.endsAt = Date.now() + FINISH_COUNTDOWN_MS;
	room.endTimer = setTimeout(() => {
		endRound(room).catch((error) => console.error(error));
	}, FINISH_COUNTDOWN_MS);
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

	room.sendPage(player);
	room.broadcastState();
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

export async function endIfAllDone(room: Room) {
	if (room.phase !== 'playing') return;
	const active = [...room.players.values()].filter((p) => p.progress);
	if (active.length > 0 && active.every((p) => p.progress && isDone(p.progress)))
		await endRound(room);
}

async function endRound(room: Room) {
	if (room.phase !== 'playing' || room.endId === null || !room.start) return;

	for (const player of room.players.values()) {
		if (player.progress && !isDone(player.progress)) player.progress.gaveUp = true;
	}
	room.phase = 'ended';
	room.stopCountdown();
	room.broadcastState();

	const players = [...room.players.values()].flatMap(({ id, username, avatarUrl, progress }) =>
		progress ? [{ id, username, avatarUrl, progress }] : []
	);
	if (players.length > 0) {
		await app.finishRound({
			kind: room.kind,
			startId: Number(room.start.id),
			endId: room.endId,
			startedAt: room.startedAt,
			dailyPuzzleId: room.dailyPuzzleId,
			players,
			chat: room.roundChat
		});
	}
	room.roundChat = [];

	// A daily is over after one round.
	if (room.kind !== 'lobby') {
		for (const player of room.players.values()) releaseUser(player.id, room.id);
	}
}
