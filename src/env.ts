import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_URL: {},
	OSU_CLIENT_ID: {},
	OSU_CLIENT_SECRET: {},
	OSU_OAUTH_REDIRECT_URI: {},

	// Signs the login cookie and WebSocket tokens. Same value on the game server.
	SESSION_SECRET: {},
	// Lets the game server call /api/internal/*. Same value on both.
	GAME_SECRET: {},

	GAME_URL: { schema: (value) => value || 'http://localhost:1999' }
});
