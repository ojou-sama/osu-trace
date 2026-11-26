import * as env from '$app/env/private';

export const getGameUrl = () => env.GAME_URL.replace(/\/$/, '');
