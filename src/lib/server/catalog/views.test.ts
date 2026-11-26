import { describe, expect, it } from 'vitest';
import { toBeatmapsetView, toCard, type SetRow } from './views';

const set: SetRow = {
	id: 7,
	status: 'ranked',
	rankedDate: new Date('2020-01-02T03:04:05Z'),
	submittedDate: null,
	artist: 'Camellia',
	title: 'Exit This Earth',
	source: ' Some Game ',
	tags: 'Tag Other tag',
	creator: 'host',
	creatorId: 10
};

describe('toBeatmapsetView', () => {
	it('lists every owner of a collab difficulty and sorts difficulties by stars', () => {
		const view = toBeatmapsetView(set, [
			{ id: 2, version: 'Collab', stars: 5, ownerId: 11, ownerName: 'guest' },
			{ id: 2, version: 'Collab', stars: 5, ownerId: 12, ownerName: 'guest2' },
			{ id: 1, version: 'Easy', stars: 1.5, ownerId: 10, ownerName: 'host' }
		]);

		expect(view.difficulties.map((d) => [d.version, d.mappers.map((m) => m.id)])).toEqual([
			['Easy', [10]],
			['Collab', [11, 12]]
		]);
	});

	it('turns artist, title, source and tags into search links, lowercased and deduplicated', () => {
		const view = toBeatmapsetView(set, []);

		expect(view.artist.key).toBe('s:artist:camellia');
		expect(view.source).toEqual({ key: 's:source:some game', label: 'Some Game' });
		expect(view.tags.map((t) => t.key)).toEqual(['s:tag:tag', 's:tag:other']);
		expect(view.mapper.key).toBe('u:10');
		expect(view.rankedDate).toBe('2020-01-02T03:04:05.000Z');
	});

	it('keeps every tag, including numbers and non-latin script', () => {
		const tags = ['2020', '東方', 'ボーカル', ...Array.from({ length: 40 }, (_, i) => `t${i}`)];
		const view = toBeatmapsetView({ ...set, tags: tags.join(' ') }, []);
		expect(view.tags.map((t) => t.label)).toEqual(tags);
	});

	it('copes with a set that has no source or tags yet', () => {
		const view = toBeatmapsetView({ ...set, source: null, tags: null }, []);
		expect(view.source).toBeNull();
		expect(view.tags).toEqual([]);
	});
});

describe('toCard', () => {
	it('builds the cover url from the set id', () => {
		expect(toCard(set).cover).toBe('https://assets.ppy.sh/beatmaps/7/covers/card.jpg');
	});
});
