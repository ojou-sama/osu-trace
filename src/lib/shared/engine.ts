import {
	beatmapsetKey,
	cardLinks,
	linksOf,
	parseKey,
	wordsOf,
	wordsOnPage,
	type BeatmapsetCard,
	type PageKey,
	type PageView,
	type SearchPage,
	type SearchView
} from './pages.ts';
import { MAX_MOVES, type PlayerState, type Scoring } from './protocol.ts';

/** Results added to a search page with "Load more". */
export type SearchExtra = { results: BeatmapsetCard[]; cursor: string | null };

export type HistoryEntry = { key: PageKey; extra: SearchExtra | null };

export type PlayerProgress = {
	/** Every page visited, in order. */
	path: PageKey[];
	/** Back history. */
	stack: HistoryEntry[];
	startedAt: number;
	/** Links on the current page. */
	allowed: Set<PageKey>;
	/** Words on the current page. */
	words: Set<string>;
	finishedAt: number | null;
	gaveUp: boolean;
};

export function newProgress(startKey: PageKey, now = Date.now()): PlayerProgress {
	return {
		path: [startKey],
		stack: [{ key: startKey, extra: null }],
		startedAt: now,
		allowed: new Set(),
		words: new Set(),
		finishedAt: null,
		gaveUp: false
	};
}

export function finishTime(progress: PlayerProgress): number | null {
	return progress.finishedAt === null ? null : progress.finishedAt - progress.startedAt;
}

export function moveCount(progress: PlayerProgress): number {
	return progress.path.length - 1;
}

export function isDone(progress: PlayerProgress): boolean {
	return progress.finishedAt !== null || progress.gaveUp;
}

/** Call after anything that costs a move. */
function applyMoveLimit(progress: PlayerProgress): void {
	if (progress.finishedAt === null && moveCount(progress) >= MAX_MOVES) progress.gaveUp = true;
}

export type MoveCheck = { ok: true; key: PageKey } | { ok: false; reason: string };

function isBuiltSearch(progress: PlayerProgress, key: PageKey): boolean {
	const parsed = parseKey(key);
	if (parsed?.type !== 'search' || parsed.field !== 'words') return false;
	const words = wordsOf(parsed.query);
	return words.length > 0 && words.every((word) => progress.words.has(word));
}

/** Allows a link on the current page, or a search made of its words. */
export function checkMove(progress: PlayerProgress, key: PageKey): MoveCheck {
	if (isDone(progress)) return { ok: false, reason: 'You are already done with this round' };
	if (!progress.allowed.has(key) && !isBuiltSearch(progress, key))
		return { ok: false, reason: 'That link is not on your current page' };
	return { ok: true, key };
}

export function checkBack(progress: PlayerProgress): MoveCheck {
	if (isDone(progress)) return { ok: false, reason: 'You are already done with this round' };
	if (progress.stack.length < 2) return { ok: false, reason: 'Nothing to go back to' };
	return { ok: true, key: progress.stack[progress.stack.length - 2].key };
}

export function enterPage(progress: PlayerProgress, key: PageKey, how: 'move' | 'back'): void {
	progress.path.push(key);
	if (how === 'back') progress.stack.pop();
	else progress.stack.push({ key, extra: null });
}

export function currentPage(progress: PlayerProgress): HistoryEntry {
	return progress.stack[progress.stack.length - 1];
}

/** Replaces the current page, such as when a search is switched to exact. Not a move. */
export function swapPage(progress: PlayerProgress, view: PageView): void {
	progress.path[progress.path.length - 1] = view.key;
	progress.stack[progress.stack.length - 1] = { key: view.key, extra: null };
	showPage(progress, view);
}

/** Sets what the player can do on the current page. */
export function showPage(progress: PlayerProgress, view: PageView): void {
	const loaded = currentPage(progress).extra?.results ?? [];
	progress.allowed = new Set([...linksOf(view), ...loaded.flatMap(cardLinks)]);
	progress.words = new Set(wordsOnPage(view));
}

export function arrive(
	progress: PlayerProgress,
	key: PageKey,
	view: PageView,
	how: 'move' | 'back',
	endId: number,
	now = Date.now()
): void {
	enterPage(progress, key, how);
	showPage(progress, view);
	if (key === beatmapsetKey(endId)) progress.finishedAt = now;
	applyMoveLimit(progress);
}

/** "Load more". Counts as a move, and records the search page again in the path. */
export function addResults(progress: PlayerProgress, base: SearchView, next: SearchPage): void {
	const page = currentPage(progress);
	progress.path.push(page.key);
	applyMoveLimit(progress);
	const loaded = page.extra?.results ?? [];
	const seen = new Set([...base.results, ...loaded].map((card) => card.key));
	const fresh = next.results.filter((card) => !seen.has(card.key));

	page.extra = { results: [...loaded, ...fresh], cursor: next.cursor };
	for (const key of fresh.flatMap(cardLinks)) progress.allowed.add(key);
}

/** Finished players first (by clicks or time), then playing, then gave up. */
export function sortStandings<T extends Pick<PlayerState, 'status' | 'moves' | 'timeMs'>>(
	players: T[],
	scoring: Scoring
): T[] {
	const rank = (p: T) => (p.status === 'finished' ? 0 : p.status === 'gaveup' ? 2 : 1);
	const time = (p: T) => p.timeMs ?? 0;

	return [...players].sort((a, b) => {
		if (rank(a) !== rank(b)) return rank(a) - rank(b);
		if (rank(a) !== 0) return a.moves - b.moves;
		return scoring === 'time' ? time(a) - time(b) : a.moves - b.moves || time(a) - time(b);
	});
}
