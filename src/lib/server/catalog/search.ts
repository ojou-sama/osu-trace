import { desc, eq, sql, type SQL } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { catalogSets, wordsIn } from '#lib/server/db/schema.ts';
import {
	searchKey,
	wordsOf,
	type SearchField,
	type SearchPage,
	type SearchView
} from '#lib/shared/pages.ts';
import { cardColumns, toCard } from './views';

const PAGE_SIZE = 50;

const textArray = (values: string[]) =>
	sql`ARRAY[${sql.join(
		values.map((value) => sql`${value}`),
		sql`, `
	)}]::text[]`;

const popularFirst = [desc(catalogSets.favouriteCount), desc(catalogSets.id)];

/** What a search matches, and how its results are ordered. */
function criteria(field: SearchField, query: string): { where: SQL; order: SQL[] } {
	const text = query.toLowerCase();

	if (field === 'tag') {
		const tags = sql`string_to_array(lower(${catalogSets.tags}), ' ')`;
		return { where: sql`${tags} @> ${textArray([text])}`, order: popularFirst };
	}
	if (field !== 'words') {
		return { where: eq(sql`lower(${catalogSets[field]})`, text), order: popularFirst };
	}

	const words = [...new Set(wordsOf(text))];
	const { artist, title, creator, tags } = catalogSets;
	const all = wordsIn(artist, title, creator, tags);
	const main = wordsIn(artist, title, creator);
	const sum = (parts: SQL[]) => sql.join(parts, sql` + `);
	const has = (column: SQL, word: string) => sql`(${column} @> ${textArray([word])})::int`;

	return {
		where: sql`${all} && ${textArray(words)}`,
		order: [
			// Most words matched, then matches outside tags, then popularity.
			desc(sum(words.map((word) => has(all, word)))),
			desc(sum(words.map((word) => has(main, word)))),
			...popularFirst
		]
	};
}

async function searchSets(field: SearchField, query: string, offset: number) {
	const { where, order } = criteria(field, query);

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

export async function getSearch(field: SearchField, query: string): Promise<SearchView> {
	const key = searchKey(field, query);
	return { type: 'search', key, field, query, ...(await searchSets(field, query, 0)) };
}

/** A later page of results. The cursor is the number of results already shown. */
export async function getSearchPage(
	field: SearchField,
	query: string,
	cursor: string
): Promise<SearchPage | null> {
	const offset = Number(cursor);
	if (!Number.isInteger(offset) || offset < 0) return null;
	const { results, cursor: next } = await searchSets(field, query, offset);
	return { results, cursor: next };
}
