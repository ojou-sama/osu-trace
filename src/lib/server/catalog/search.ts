import { and, desc, eq, inArray, sql, type SQL, type SQLWrapper } from 'drizzle-orm';
import { union } from 'drizzle-orm/pg-core';
import { db } from '#lib/server/db/index.ts';
import { catalogBeatmaps, catalogOwners, catalogSets, wordsIn } from '#lib/server/db/schema.ts';
import {
	searchKey,
	wordsOf,
	type SearchField,
	type SearchPage,
	type SearchView
} from '#lib/shared/pages.ts';
import { cardColumns, toCard } from './views';

const PAGE_SIZE = 50;

type Search = { field: SearchField; query: string; exact: boolean };

const textArray = (values: string[]) =>
	sql`ARRAY[${sql.join(
		values.map((value) => sql`${value}`),
		sql`, `
	)}]::text[]`;

const popularFirst = [desc(catalogSets.favouriteCount), desc(catalogSets.id)];

/** Whether one field is the whole query, ignoring case. */
function exactMatch(field: Exclude<SearchField, 'words'>, text: string): SQL {
	if (field !== 'tag') return eq(sql`lower(${catalogSets[field]})`, text);
	const tags = sql`string_to_array(lower(${catalogSets.tags}), ' ')`;
	return sql`${tags} @> ${textArray([text])}`;
}

/** Sets with the word in their details, a difficulty name or a difficulty owner's name. */
function setsWithWord(word: string) {
	const has = (...columns: SQLWrapper[]) => sql`${wordsIn(...columns)} @> ${textArray([word])}`;
	const { id, artist, title, creator, source, tags } = catalogSets;

	return union(
		db
			.select({ id })
			.from(catalogSets)
			.where(has(artist, title, creator, source, tags)),
		db
			.select({ id: catalogBeatmaps.setId })
			.from(catalogBeatmaps)
			.where(has(catalogBeatmaps.version)),
		db
			.select({ id: catalogBeatmaps.setId })
			.from(catalogOwners)
			.innerJoin(catalogBeatmaps, eq(catalogBeatmaps.id, catalogOwners.beatmapId))
			.where(has(catalogOwners.username))
	);
}

/** What a search matches, and how its results are ordered. */
function criteria({ field, query, exact }: Search): { where: SQL; order: SQL[] } {
	const text = query.toLowerCase();
	const words = [...new Set(wordsOf(text))];

	// A query without letters or numbers has no words, so only the whole field can match it.
	if (field !== 'words' && (exact || words.length === 0)) {
		return { where: exactMatch(field, text), order: popularFirst };
	}

	if (words.length === 0) return { where: sql`false`, order: popularFirst };

	const { artist, title, creator } = catalogSets;
	const main = wordsIn(artist, title, creator);
	const inMain = (word: string) => sql`(${main} @> ${textArray([word])})::int`;

	return {
		// Every word must appear somewhere in the set.
		where: and(...words.map((word) => inArray(catalogSets.id, setsWithWord(word))))!,
		// Most words in the artist, title or mapper, then popularity.
		order: [desc(sql.join(words.map(inMain), sql` + `)), ...popularFirst]
	};
}

async function searchSets(search: Search, offset: number) {
	const { where, order } = criteria(search);

	const [{ total }] = await db
		.select({ total: sql<number>`count(*)::int` })
		.from(catalogSets)
		.where(where);
	const rows = await db
		.select(cardColumns)
		.from(catalogSets)
		.where(where)
		.orderBy(...order)
		.limit(PAGE_SIZE)
		.offset(offset);

	const next = offset + rows.length;
	return { total, results: rows.map(toCard), cursor: next < total ? String(next) : null };
}

export async function getSearch(search: Search): Promise<SearchView> {
	const { field, query, exact } = search;
	const key = searchKey(field, query, exact);
	return { type: 'search', key, field, query, exact, ...(await searchSets(search, 0)) };
}

/** A later page of results. The cursor is the number of results already shown. */
export async function getSearchPage(search: Search, cursor: string): Promise<SearchPage | null> {
	const offset = Number(cursor);
	if (!Number.isInteger(offset) || offset < 0) return null;
	const { results, cursor: next } = await searchSets(search, offset);
	return { results, cursor: next };
}
