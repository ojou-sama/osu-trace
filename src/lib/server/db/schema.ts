import { sql, type SQLWrapper } from 'drizzle-orm';
import {
	boolean,
	date,
	index,
	integer,
	jsonb,
	pgSchema,
	pgTable,
	primaryKey,
	real,
	serial,
	text,
	timestamp,
	uniqueIndex,
	uuid
} from 'drizzle-orm/pg-core';

/** Lowercase words of the given columns, as an array. */
export const wordsIn = (...columns: SQLWrapper[]) =>
	sql`regexp_split_to_array(lower(${sql.join(
		columns.map((column) => sql`coalesce(${column}, '')`),
		sql.raw(" || ' ' || ")
	)}), '[^[:alnum:]]+')`;

/** Every ranked, approved and loved beatmapset. Filled by scripts/catalog. */
export const catalog = pgSchema('catalog');

export const catalogSets = catalog.table(
	'sets',
	{
		id: integer('id').primaryKey(),
		status: text('status').notNull(),
		rankedDate: timestamp('ranked_date', { withTimezone: true }),
		submittedDate: timestamp('submitted_date', { withTimezone: true }),
		artist: text('artist').notNull().default(''),
		title: text('title').notNull().default(''),
		source: text('source'),
		tags: text('tags'),
		/** The user who uploaded the set. */
		creator: text('creator').notNull(),
		creatorId: integer('creator_id').notNull(),
		favouriteCount: integer('favourite_count').notNull().default(0)
	},
	(table) => [
		index('catalog_sets_artist').on(sql`lower(${table.artist})`),
		index('catalog_sets_title').on(sql`lower(${table.title})`),
		index('catalog_sets_source').on(sql`lower(${table.source})`),
		index('catalog_sets_tags').using('gin', sql`string_to_array(lower(${table.tags}), ' ')`),
		index('catalog_sets_all_words').using(
			'gin',
			wordsIn(table.artist, table.title, table.creator, table.source, table.tags)
		),
		index('catalog_sets_creator').on(table.creatorId)
	]
);

export const catalogBeatmaps = catalog.table(
	'beatmaps',
	{
		id: integer('id').primaryKey(),
		setId: integer('set_id').notNull(),
		version: text('version').notNull(),
		/** 0 osu, 1 taiko, 2 catch, 3 mania (the osu! API's mode_int). */
		mode: integer('mode').notNull(),
		stars: real('stars').notNull()
	},
	(table) => [
		index('catalog_beatmaps_set').on(table.setId),
		index('catalog_beatmaps_words').using('gin', wordsIn(table.version))
	]
);

/** Difficulty owners. A collab has several. */
export const catalogOwners = catalog.table(
	'owners',
	{
		beatmapId: integer('beatmap_id').notNull(),
		userId: integer('user_id').notNull(),
		username: text('username').notNull()
	},
	(table) => [
		primaryKey({ columns: [table.beatmapId, table.userId] }),
		index('catalog_owners_user').on(table.userId),
		index('catalog_owners_words').using('gin', wordsIn(table.username))
	]
);

export const users = pgTable('users', {
	id: serial('id').primaryKey(),
	osuId: integer('osu_id').notNull().unique(),
	username: text('username').notNull(),
	avatarUrl: text('avatar_url'),
	isAdmin: boolean('is_admin').notNull().default(false),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

/** A lobby that has played at least one round. The game server makes the ids. */
export const lobbies = pgTable('lobbies', {
	id: uuid('id').primaryKey(),
	/** The four letter join code, which later lobbies can reuse. */
	code: text('code').notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

/** One press of Start in a lobby: all the rounds that follow from it. */
export const matches = pgTable(
	'matches',
	{
		id: uuid('id').primaryKey(),
		lobbyId: uuid('lobby_id')
			.notNull()
			.references(() => lobbies.id, { onDelete: 'cascade' }),
		roundCount: integer('round_count').notNull(),
		scoring: text('scoring').notNull(),
		timeLimit: integer('time_limit').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('matches_lobby').on(table.lobbyId)]
);

/** One round. */
export const games = pgTable('games', {
	id: serial('id').primaryKey(),
	mode: text('mode').notNull(),
	status: text('status').notNull().default('pending'),
	startBeatmapsetId: integer('start_beatmapset_id').notNull(),
	endBeatmapsetId: integer('end_beatmapset_id').notNull(),
	createdByUserId: integer('created_by_user_id').references(() => users.id, {
		onDelete: 'set null'
	}),
	/** Null for dailies. */
	matchId: uuid('match_id').references(() => matches.id, { onDelete: 'set null' }),
	/** Counting from 1 within the match. */
	roundNumber: integer('round_number'),
	startedAt: timestamp('started_at', { withTimezone: true }),
	endedAt: timestamp('ended_at', { withTimezone: true }),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const paths = pgTable('paths', {
	id: serial('id').primaryKey(),
	gameId: integer('game_id')
		.notNull()
		.references(() => games.id, { onDelete: 'cascade' }),
	userId: integer('user_id')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	moveCount: integer('move_count').notNull().default(0),
	durationMs: integer('duration_ms'),
	isValid: boolean('is_valid').notNull().default(true),
	/** Set while the player keeps this path as a favorite. */
	favoritedAt: timestamp('favorited_at', { withTimezone: true }),
	pathData: jsonb('path_data')
		.notNull()
		.default(sql`'[]'::jsonb`),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const records = pgTable(
	'records',
	{
		id: serial('id').primaryKey(),
		fromBeatmapsetId: integer('from_beatmapset_id').notNull(),
		toBeatmapsetId: integer('to_beatmapset_id').notNull(),
		userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
		gameId: integer('game_id').references(() => games.id, { onDelete: 'set null' }),
		recordType: text('record_type').notNull().default('shortest_path'),
		pathLength: integer('path_length').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		uniqueIndex('records_unique_connection_type').on(
			table.fromBeatmapsetId,
			table.toBeatmapsetId,
			table.recordType
		)
	]
);

export const dailyPuzzles = pgTable('daily_puzzles', {
	id: serial('id').primaryKey(),
	puzzleDate: date('puzzle_date').notNull().unique(),
	startBeatmapsetId: integer('start_beatmapset_id').notNull(),
	endBeatmapsetId: integer('end_beatmapset_id').notNull(),
	createdByUserId: integer('created_by_user_id').references(() => users.id, {
		onDelete: 'set null'
	}),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const lobbyChat = pgTable('lobby_chat', {
	id: serial('id').primaryKey(),
	lobbyId: uuid('lobby_id')
		.notNull()
		.references(() => lobbies.id, { onDelete: 'cascade' }),
	userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
	message: text('message').notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

/** A daily someone has started but not finished, so they can come back to it. */
export const dailyRuns = pgTable(
	'daily_runs',
	{
		dailyPuzzleId: integer('daily_puzzle_id')
			.notNull()
			.references(() => dailyPuzzles.id, { onDelete: 'cascade' }),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		/** A DailyRun from the game server. */
		state: jsonb('state').notNull()
	},
	(table) => [primaryKey({ columns: [table.dailyPuzzleId, table.userId] })]
);

/** A finished daily: the player reached the end or gave up. */
export const dailyAttempts = pgTable(
	'daily_attempts',
	{
		id: serial('id').primaryKey(),
		dailyPuzzleId: integer('daily_puzzle_id')
			.notNull()
			.references(() => dailyPuzzles.id, { onDelete: 'cascade' }),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		gameId: integer('game_id')
			.notNull()
			.references(() => games.id, { onDelete: 'cascade' }),
		moveCount: integer('move_count').notNull(),
		finished: boolean('finished').notNull().default(false),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [uniqueIndex('daily_attempts_one_per_user').on(table.dailyPuzzleId, table.userId)]
);
