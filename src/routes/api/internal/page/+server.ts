import { json } from '@sveltejs/kit';
import { getPageView } from '#lib/server/catalog/pages.ts';
import { requireGameSecret } from '#lib/server/auth/game-secret.ts';
import { parseKey } from '#lib/shared/pages.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request, url }) => {
	requireGameSecret(request);

	const key = parseKey(url.searchParams.get('key') ?? '');
	if (!key) return json({ error: 'Invalid page key' }, { status: 400 });

	const view = await getPageView(key);
	if (!view) return json({ error: 'Page not found' }, { status: 404 });
	return json(view);
};
