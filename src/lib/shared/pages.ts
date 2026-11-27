// Page keys:
//   b:<id>               beatmapset
//   u:<id>               user
//   s:<field>:<query>    search results
//   x:<field>:<query>    search results, exact match on that field

export type PageKey = string;

/** The first four come from links. "words" is a search built from words on a page. */
const SEARCH_FIELDS = ['artist', 'title', 'source', 'tag', 'words'] as const;
export type SearchField = (typeof SEARCH_FIELDS)[number];

export type ParsedKey =
	| { type: 'beatmapset'; id: number }
	| { type: 'user'; id: number }
	| { type: 'search'; field: SearchField; query: string; exact: boolean };

export const beatmapsetKey = (id: number): PageKey => `b:${id}`;
export const userKey = (id: number): PageKey => `u:${id}`;
export const searchKey = (field: SearchField, query: string, exact = false): PageKey =>
	`${exact ? 'x' : 's'}:${field}:${query.trim().toLowerCase()}`;

export function parseKey(key: string): ParsedKey | null {
	if (typeof key !== 'string' || key.length < 3 || key.length > 500) return null;
	const kind = key.slice(0, 2);
	const rest = key.slice(2);

	if (kind === 'b:' || kind === 'u:') {
		const id = Number(rest);
		if (!Number.isInteger(id) || id <= 0) return null;
		return kind === 'b:' ? { type: 'beatmapset', id } : { type: 'user', id };
	}

	if (kind === 's:' || kind === 'x:') {
		const exact = kind === 'x:';
		const field = SEARCH_FIELDS.find((name) => rest.startsWith(`${name}:`));
		const query = field ? rest.slice(field.length + 1).trim() : '';
		if (!field || !query || (exact && field === 'words')) return null;
		return { type: 'search', field, query, exact };
	}

	return null;
}

export type Link = { key: PageKey; label: string };

export type UserRef = { key: PageKey; id: number; name: string; avatarUrl: string };

export type BeatmapsetCard = {
	key: PageKey;
	id: number;
	cover: string;
	artist: string;
	title: string;
	mapper: string;
	mapperKey: PageKey;
};

export type BeatmapsetView = {
	type: 'beatmapset';
	key: PageKey;
	id: number;
	cover: string;
	artist: Link;
	title: Link;
	mapper: UserRef;
	status: string;
	submittedDate: string | null;
	rankedDate: string | null;
	source: Link | null;
	tags: Link[];
	difficulties: { id: number; version: string; stars: number; mappers: UserRef[] }[];
};

export const cardCover = (id: number) => `https://assets.ppy.sh/beatmaps/${id}/covers/card.jpg`;

export const cardOf = (view: BeatmapsetView): BeatmapsetCard => ({
	key: view.key,
	id: view.id,
	cover: view.cover,
	artist: view.artist.label,
	title: view.title.label,
	mapper: view.mapper.name,
	mapperKey: view.mapper.key
});

export type UserView = {
	type: 'user';
	key: PageKey;
	id: number;
	username: string;
	avatarUrl: string;
	sections: { title: string; beatmapsets: BeatmapsetCard[] }[];
};

export type SearchView = {
	type: 'search';
	key: PageKey;
	field: SearchField;
	query: string;
	exact: boolean;
	total: number;
	results: BeatmapsetCard[];
	/** For loading more results. Null when there are none. */
	cursor: string | null;
};

export type SearchPage = { results: BeatmapsetCard[]; cursor: string | null };

export type PageView = BeatmapsetView | UserView | SearchView;

/** A search for a difficulty's name, or null if it has no letters or numbers to search. */
export const difficultyKey = (version: string): PageKey | null =>
	wordsOf(version).length ? searchKey('words', version) : null;

/** The set and its mapper. */
export const cardLinks = (card: BeatmapsetCard): PageKey[] => [card.key, card.mapperKey];

/** Every page linked from this page. */
export function linksOf(view: PageView): PageKey[] {
	const keys = new Set<PageKey>();

	if (view.type === 'beatmapset') {
		keys.add(view.artist.key);
		keys.add(view.title.key);
		keys.add(view.mapper.key);
		if (view.source) keys.add(view.source.key);
		for (const tag of view.tags) keys.add(tag.key);
		for (const diff of view.difficulties) {
			const search = difficultyKey(diff.version);
			if (search) keys.add(search);
			for (const mapper of diff.mappers) keys.add(mapper.key);
		}
	} else {
		const cards =
			view.type === 'user' ? view.sections.flatMap((section) => section.beatmapsets) : view.results;
		for (const key of cards.flatMap(cardLinks)) keys.add(key);
	}

	keys.delete(view.key);
	return [...keys];
}

export const wordsOf = (text: string): string[] =>
	text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** The words a player can add to a search from this page. */
export function wordsOnPage(view: PageView): string[] {
	if (view.type !== 'beatmapset') return [];
	const links = [view.artist, view.title, ...(view.source ? [view.source] : []), ...view.tags];
	const versions = view.difficulties.map((diff) => diff.version);
	return [...links.map((link) => link.label), view.mapper.name, ...versions].flatMap(wordsOf);
}

export const searchLabel = ({
	field,
	query,
	exact
}: Pick<SearchView, 'field' | 'query' | 'exact'>) =>
	`${field === 'words' ? 'search' : field}: ${query}${exact ? ' (exact)' : ''}`;

/** A page's display name, or "?" if the page is not loaded. */
export function labelOf(view: PageView | undefined): string {
	if (!view) return '?';
	if (view.type === 'beatmapset') return `${view.artist.label} - ${view.title.label}`;
	if (view.type === 'user') return view.username;
	return searchLabel(view);
}

/** A beatmapset page's mapper, or null for other pages. */
export const mapperOf = (view: PageView | undefined): string | null =>
	view?.type === 'beatmapset' ? view.mapper.name : null;
