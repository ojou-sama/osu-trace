import {
	beatmapsetKey,
	searchKey,
	userKey,
	type BeatmapsetCard,
	type BeatmapsetView,
	type UserRef
} from '#lib/shared/pages.ts';
import { catalogSets } from '#lib/server/db/schema.ts';

export type SetRow = {
	id: number;
	status: string;
	rankedDate: Date | null;
	submittedDate: Date | null;
	artist: string;
	title: string;
	source: string | null;
	tags: string | null;
	creator: string;
	creatorId: number;
};

/** One row per difficulty and owner. */
export type DifficultyRow = {
	id: number;
	version: string;
	stars: number;
	ownerId: number | null;
	ownerName: string | null;
};

export const cardColumns = {
	id: catalogSets.id,
	artist: catalogSets.artist,
	title: catalogSets.title,
	creator: catalogSets.creator,
	creatorId: catalogSets.creatorId
};

export const avatarUrl = (userId: number) => `https://a.ppy.sh/${userId}`;

export const userRef = (id: number, name?: string | null): UserRef => ({
	key: userKey(id),
	id,
	name: name || '?',
	avatarUrl: avatarUrl(id)
});

export const toCard = (
	set: Pick<SetRow, 'id' | 'artist' | 'title' | 'creator' | 'creatorId'>
): BeatmapsetCard => ({
	key: beatmapsetKey(set.id),
	id: set.id,
	cover: `https://assets.ppy.sh/beatmaps/${set.id}/covers/card.jpg`,
	artist: set.artist || '?',
	title: set.title || '?',
	mapper: set.creator || '?',
	mapperKey: userKey(set.creatorId)
});

export function toBeatmapsetView(set: SetRow, rows: DifficultyRow[]): BeatmapsetView {
	const difficulties = new Map<number, BeatmapsetView['difficulties'][number]>();
	for (const row of rows) {
		const difficulty = difficulties.get(row.id) ?? {
			id: row.id,
			version: row.version,
			stars: row.stars,
			mappers: []
		};
		if (row.ownerId !== null) difficulty.mappers.push(userRef(row.ownerId, row.ownerName));
		difficulties.set(row.id, difficulty);
	}

	const tags = [...new Set((set.tags ?? '').toLowerCase().split(/\s+/).filter(Boolean))];
	const source = (set.source ?? '').trim();

	return {
		type: 'beatmapset',
		key: beatmapsetKey(set.id),
		id: set.id,
		cover: `https://assets.ppy.sh/beatmaps/${set.id}/covers/cover.jpg`,
		artist: { key: searchKey('artist', set.artist), label: set.artist || '?' },
		title: { key: searchKey('title', set.title), label: set.title || '?' },
		mapper: userRef(set.creatorId, set.creator),
		status: set.status,
		submittedDate: set.submittedDate?.toISOString() ?? null,
		rankedDate: set.rankedDate?.toISOString() ?? null,
		source: source ? { key: searchKey('source', source), label: source } : null,
		tags: tags.map((tag) => ({ key: searchKey('tag', tag), label: tag })),
		difficulties: [...difficulties.values()].sort((a, b) => a.stars - b.stars)
	};
}
