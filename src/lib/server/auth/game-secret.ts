// For endpoints only the game server may call.
import * as env from '$app/env/private';
import { error } from '@sveltejs/kit';
import { timingSafeEqual } from 'node:crypto';

export function requireGameSecret(request: Request): void {
	const provided = request.headers.get('x-game-secret') ?? '';
	const a = Buffer.from(provided);
	const b = Buffer.from(env.GAME_SECRET);
	if (a.length !== b.length || !timingSafeEqual(a, b)) error(401, 'Unauthorized');
}
