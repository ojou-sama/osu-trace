import { env } from '$env/dynamic/private';

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
	if (!value) return fallback;
	const normalized = value.trim().toLowerCase();
	return normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'on';
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
	if (!value) return fallback;
	const parsed = Number(value);
	if (!Number.isInteger(parsed) || parsed <= 0) return fallback;
	return parsed;
}

export const runtimeConfig = {
	sessionSecret: env.SESSION_SECRET || env.OSU_SESSION_SECRET || '',
	singleSession: parseBoolean(env.SINGLE_SESSION, true),
	cacheTtlBeatmapsetSeconds: parsePositiveInt(env.CACHE_TTL_BEATMAPSET, 604800),
	cacheTtlLeaderboardsSeconds: parsePositiveInt(env.CACHE_TTL_LEADERBOARDS, 3600)
} as const;
