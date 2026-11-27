import { describe, expect, it } from 'vitest';
import {
	linksOf,
	parseKey,
	searchKey,
	wordsOf,
	wordsOnPage,
	type BeatmapsetView,
	type UserView
} from './pages';

describe('page keys', () => {
	it('parses valid keys and rejects bad ones', () => {
		expect(parseKey('b:123')).toEqual({ type: 'beatmapset', id: 123 });
		expect(parseKey('u:5')).toEqual({ type: 'user', id: 5 });
		expect(parseKey('s:artist:camellia')).toEqual({
			type: 'search',
			field: 'artist',
			query: 'camellia',
			exact: false
		});
		expect(parseKey('x:tag:foo')).toMatchObject({ field: 'tag', exact: true });
		expect(parseKey('x:words:foo')).toBeNull();
		expect(parseKey('s:title:re:zero')).toMatchObject({ field: 'title', query: 're:zero' });
		expect(parseKey('s:camellia')).toBeNull();
		expect(parseKey('b:abc')).toBeNull();
		expect(parseKey('b:-1')).toBeNull();
		expect(parseKey('s:tag:   ')).toBeNull();
		expect(parseKey('x:1')).toBeNull();
	});

	it('normalizes search keys', () => {
		expect(searchKey('artist', '  Camellia ')).toBe('s:artist:camellia');
		expect(searchKey('artist', 'Camellia', true)).toBe('x:artist:camellia');
	});
});

const view: BeatmapsetView = {
	type: 'beatmapset',
	key: 'b:1',
	id: 1,
	cover: '',
	artist: { key: 's:artist:x', label: 'Artist' },
	title: { key: 's:title:x', label: 'Title' },
	mapper: { key: 'u:10', id: 10, name: 'host', avatarUrl: '' },
	status: 'ranked',
	submittedDate: null,
	rankedDate: null,
	source: { key: 's:source:x', label: 'Source' },
	tags: [{ key: 's:tag:x', label: 'tag' }],
	difficulties: [
		{
			id: 1,
			version: 'Easy',
			stars: 1,
			mappers: [{ key: 'u:10', id: 10, name: 'host', avatarUrl: '' }]
		},
		{
			id: 2,
			version: 'Collab',
			stars: 5,
			mappers: [
				{ key: 'u:11', id: 11, name: 'guest', avatarUrl: '' },
				{ key: 'u:12', id: 12, name: 'guest2', avatarUrl: '' }
			]
		}
	]
};

describe('wordsOf', () => {
	it('splits on anything that is not a letter or number', () => {
		expect(wordsOf('The Big Black (Cut Ver.)')).toEqual(['the', 'big', 'black', 'cut', 'ver']);
		expect(wordsOnPage(view)).toEqual(['artist', 'title', 'source', 'tag', 'host', 'easy', 'collab']);
	});
});

describe('linksOf', () => {
	it('includes every difficulty owner (collabs too) once, and everything clickable', () => {
		expect(linksOf(view).sort()).toEqual([
			's:artist:x',
			's:source:x',
			's:tag:x',
			's:title:x',
			's:words:collab',
			's:words:easy',
			'u:10',
			'u:11',
			'u:12'
		]);
	});
});

describe('user page links', () => {
	const card = (id: number) => ({
		key: `b:${id}`,
		id,
		cover: '',
		artist: '',
		title: '',
		mapper: '',
		mapperKey: id === 1 ? 'u:5' : 'u:9'
	});
	const user: UserView = {
		type: 'user',
		key: 'u:5',
		id: 5,
		username: 'm',
		avatarUrl: '',
		sections: [
			{ title: 'Ranked', beatmapsets: [card(1), card(2)] },
			{ title: 'Guest difficulties', beatmapsets: [card(2), card(3)] }
		]
	};

	it('links to every set and other mapper once', () => {
		expect(linksOf(user).sort()).toEqual(['b:1', 'b:2', 'b:3', 'u:9']);
	});
});
