import { json } from '@sveltejs/kit';
import { requireGameSecret } from '#lib/server/auth/game-secret.ts';
import { getSearchPage } from '#lib/server/catalog/search.ts';
import { parseKey } from '#lib/shared/pages.ts';
import type { RequestHandler } from './$types';

/** More results for a search page. */
export const GET: RequestHandler = async ({ request, url }) => {
	requireGameSecret(request);

	const key = parseKey(url.searchParams.get('key') ?? '');
	const cursor = url.searchParams.get('cursor');
	const page =
		key?.type === 'search' && cursor ? await getSearchPage(key.field, key.query, cursor) : null;
	if (!page) return json({ error: 'Missing or invalid key or cursor' }, { status: 400 });

	return json(page);
};
