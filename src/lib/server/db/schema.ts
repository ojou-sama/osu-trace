import { sql } from 'drizzle-orm';
import {
	boolean,
	date,
	integer,
	jsonb,
	pgTable,
	serial,
	text,
	timestamp,
	uniqueIndex
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
	id: serial('id').primaryKey(),
	osuId: integer('osu_id').notNull().unique(),
	username: text('username').notNull(),
	avatarUrl: text('avatar_url'),
	isAdmin: boolean('is_admin').notNull().default(false),
	sessionToken: text('session_token'),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const games = pgTable('games', {
	id: serial('id').primaryKey(),
	mode: text('mode').notNull(),
	status: text('status').notNull().default('pending'),
	startBeatmapsetId: integer('start_beatmapset_id').notNull(),
	endBeatmapsetId: integer('end_beatmapset_id').notNull(),
	createdByUserId: integer('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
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
	isValid: boolean('is_valid').notNull().default(true),
	pathData: jsonb('path_data').notNull().default(sql`'[]'::jsonb`),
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
	createdByUserId: integer('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const lobbyChat = pgTable('lobby_chat', {
	id: serial('id').primaryKey(),
	gameId: integer('game_id')
		.notNull()
		.references(() => games.id, { onDelete: 'cascade' }),
	userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
	message: text('message').notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});
