import { describe, expect, it } from 'vitest';
import {
	addResults,
	arrive,
	checkBack,
	checkMove,
	currentPage,
	enterPage,
	finishTime,
	moveCount,
	newProgress,
	sortStandings,
	swapPage
} from './engine';
import type { BeatmapsetCard, PageView, SearchView } from './pages';

describe('moves', () => {
	it('only allows links on the current page', () => {
		const progress = newProgress('b:1');
		progress.allowed = new Set(['u:2', 's:tag:foo']);

		expect(checkMove(progress, 'u:2')).toEqual({ ok: true, key: 'u:2' });
		expect(checkMove(progress, 'b:999').ok).toBe(false);
	});

	it('counts clicks, not the start page, and back is a move', () => {
		const progress = newProgress('b:1');
		expect(moveCount(progress)).toBe(0);
		expect(checkBack(progress).ok).toBe(false);

		enterPage(progress, 'u:2', 'move');
		expect(moveCount(progress)).toBe(1);

		enterPage(progress, 'b:1', 'back');
		expect(moveCount(progress)).toBe(2);
	});

	it('back works like a browser: it goes all the way to the start, not in a loop', () => {
		const progress = newProgress('b:1');
		enterPage(progress, 'u:2', 'move');
		enterPage(progress, 'b:5', 'move');
		enterPage(progress, 's:tag:x', 'move');

		const visited: string[] = [];
		for (let check = checkBack(progress); check.ok; check = checkBack(progress)) {
			enterPage(progress, check.key, 'back');
			visited.push(check.key);
		}

		expect(visited).toEqual(['b:5', 'u:2', 'b:1']);
		expect(checkBack(progress).ok).toBe(false);
		expect(moveCount(progress)).toBe(6); // 3 clicks + 3 backs
	});

	it('clicking a link after going back drops the pages you backed out of', () => {
		const progress = newProgress('b:1');
		enterPage(progress, 'u:2', 'move');
		enterPage(progress, 'b:1', 'back');
		enterPage(progress, 's:tag:y', 'move');

		expect(progress.stack.map((entry) => entry.key)).toEqual(['b:1', 's:tag:y']);
		expect(progress.path).toEqual(['b:1', 'u:2', 'b:1', 's:tag:y']);
	});

	it('going back restores a search page with the results loaded before, like a browser', () => {
		const progress = newProgress('s:tag:a');
		currentPage(progress).extra = { results: [], cursor: 'next' };

		enterPage(progress, 'b:1', 'move');
		expect(currentPage(progress).extra).toBeNull(); // a new page starts clean

		enterPage(progress, 's:tag:a', 'back');
		expect(currentPage(progress).extra).toEqual({ results: [], cursor: 'next' });
	});

	it('rejects moves once finished or gave up', () => {
		const progress = newProgress('b:1');
		progress.allowed = new Set(['u:2']);
		progress.gaveUp = true;
		expect(checkMove(progress, 'u:2').ok).toBe(false);
		expect(checkBack(progress).ok).toBe(false);
	});

	it('allows a search built only from words on the page', () => {
		const progress = newProgress('b:1');
		progress.words = new Set(['the', 'big', 'black']);

		expect(checkMove(progress, 's:words:big black').ok).toBe(true);
		expect(checkMove(progress, 's:words:big dragon').ok).toBe(false);
		expect(checkMove(progress, 's:title:big black').ok).toBe(false);
	});
});

describe('standings', () => {
	const players = [
		{ status: 'gaveup' as const, moves: 1, timeMs: null },
		{ status: 'finished' as const, moves: 7, timeMs: 10_000 },
		{ status: 'playing' as const, moves: 3, timeMs: null },
		{ status: 'finished' as const, moves: 4, timeMs: 90_000 },
		{ status: 'finished' as const, moves: 4, timeMs: 60_000 }
	];
	const order = (scoring: 'clicks' | 'time') =>
		sortStandings(players, scoring).map((p) => `${p.status}:${p.moves}:${p.timeMs}`);

	it('clicks mode: fewest moves wins, time breaks ties, then playing, then gave up', () => {
		expect(order('clicks')).toEqual([
			'finished:4:60000',
			'finished:4:90000',
			'finished:7:10000',
			'playing:3:null',
			'gaveup:1:null'
		]);
	});

	it('time mode: fastest finish wins regardless of moves', () => {
		expect(order('time')).toEqual([
			'finished:7:10000',
			'finished:4:60000',
			'finished:4:90000',
			'playing:3:null',
			'gaveup:1:null'
		]);
	});
});

describe('timing', () => {
	it('measures time from the player start to finish', () => {
		const progress = newProgress('b:1', 1_000);
		expect(finishTime(progress)).toBeNull();
		progress.finishedAt = 6_500;
		expect(finishTime(progress)).toBe(5_500);
	});
});

const card = (id: number): BeatmapsetCard => ({
	key: `b:${id}`,
	id,
	cover: '',
	artist: '',
	title: '',
	mapper: '',
	mapperKey: `u:${id}0`
});
const search = (results: BeatmapsetCard[]): SearchView => ({
	type: 'search',
	key: 's:tag:x',
	field: 'tag',
	query: 'x',
	exact: false,
	total: 10,
	results,
	cursor: '2'
});

describe('arrive', () => {
	it('allows the new page links, and finishes on the end beatmapset', () => {
		const progress = newProgress('s:tag:x', 1_000);
		arrive(progress, 'b:5', search([card(7)]), 'move', 99, 2_000); // the view only supplies the links
		expect([...progress.allowed]).toEqual(['b:7', 'u:70']);
		expect(progress.finishedAt).toBeNull();

		arrive(progress, 'b:99', search([]) as PageView, 'move', 99, 3_000);
		expect(progress.finishedAt).toBe(3_000);
		expect(finishTime(progress)).toBe(2_000);
	});

	it('going back allows the results that were loaded on that page', () => {
		const progress = newProgress('s:tag:x');
		arrive(progress, 's:tag:x', search([]), 'move', 99);
		addResults(progress, search([]), { results: [card(8)], cursor: null });
		arrive(progress, 'b:1', search([]), 'move', 99);
		arrive(progress, 's:tag:x', search([]), 'back', 99);

		expect(progress.allowed.has('b:8')).toBe(true);
	});
});

describe('move limit', () => {
	const walk = (moves: number) => {
		const progress = newProgress('b:1');
		for (let i = 0; i < moves; i++) arrive(progress, 'u:2', search([]), 'move', 99);
		return progress;
	};

	it('stops the player on the 99th move', () => {
		expect(walk(98).gaveUp).toBe(false);
		expect(walk(99).gaveUp).toBe(true);
		expect(checkBack(walk(99)).ok).toBe(false);
	});

	it('still counts as finished when the 99th move reaches the end', () => {
		const progress = walk(98);
		arrive(progress, 'b:99', search([]), 'move', 99);
		expect(progress.finishedAt).not.toBeNull();
		expect(progress.gaveUp).toBe(false);
	});

	it('counts load more', () => {
		const progress = walk(98);
		addResults(progress, search([]), { results: [], cursor: null });
		expect(progress.gaveUp).toBe(true);
	});
});

describe('swapPage', () => {
	it('replaces the current page without counting a move, and back returns to it', () => {
		const progress = newProgress('b:1');
		arrive(progress, 's:tag:x', search([card(7)]), 'move', 99);

		swapPage(progress, { ...search([card(8)]), key: 'x:tag:x', exact: true });

		expect(moveCount(progress)).toBe(1);
		expect(progress.path).toEqual(['b:1', 'x:tag:x']);
		expect([...progress.allowed]).toEqual(['b:8', 'u:80']);

		arrive(progress, 'b:8', search([]), 'move', 99);
		expect(checkBack(progress)).toEqual({ ok: true, key: 'x:tag:x' });
	});
});

describe('addResults', () => {
	it('adds new results as links, skips ones already shown, and moves the cursor', () => {
		const progress = newProgress('s:tag:x');
		const base = search([card(1)]);

		addResults(progress, base, { results: [card(1), card(2)], cursor: '3' });

		expect(currentPage(progress).extra).toEqual({ results: [card(2)], cursor: '3' });
		expect([...progress.allowed]).toEqual(['b:2', 'u:20']);
		expect(moveCount(progress)).toBe(1); // loading more costs a move
		expect(progress.stack).toHaveLength(1); // but is not a page to go back to
	});
});
