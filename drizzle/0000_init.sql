CREATE SCHEMA "catalog";
--> statement-breakpoint
CREATE TABLE "catalog"."beatmaps" (
	"id" integer PRIMARY KEY NOT NULL,
	"set_id" integer NOT NULL,
	"version" text NOT NULL,
	"mode" integer NOT NULL,
	"stars" real NOT NULL
);
--> statement-breakpoint
CREATE TABLE "catalog"."owners" (
	"beatmap_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"username" text NOT NULL,
	CONSTRAINT "owners_beatmap_id_user_id_pk" PRIMARY KEY("beatmap_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "catalog"."sets" (
	"id" integer PRIMARY KEY NOT NULL,
	"status" text NOT NULL,
	"ranked_date" timestamp with time zone,
	"submitted_date" timestamp with time zone,
	"artist" text DEFAULT '' NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"source" text,
	"tags" text,
	"creator" text NOT NULL,
	"creator_id" integer NOT NULL,
	"favourite_count" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_attempts" (
	"id" serial PRIMARY KEY NOT NULL,
	"daily_puzzle_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"game_id" integer NOT NULL,
	"move_count" integer NOT NULL,
	"finished" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_puzzles" (
	"id" serial PRIMARY KEY NOT NULL,
	"puzzle_date" date NOT NULL,
	"start_beatmapset_id" integer NOT NULL,
	"end_beatmapset_id" integer NOT NULL,
	"created_by_user_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "daily_puzzles_puzzle_date_unique" UNIQUE("puzzle_date")
);
--> statement-breakpoint
CREATE TABLE "games" (
	"id" serial PRIMARY KEY NOT NULL,
	"mode" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"start_beatmapset_id" integer NOT NULL,
	"end_beatmapset_id" integer NOT NULL,
	"created_by_user_id" integer,
	"started_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lobby_chat" (
	"id" serial PRIMARY KEY NOT NULL,
	"game_id" integer NOT NULL,
	"user_id" integer,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paths" (
	"id" serial PRIMARY KEY NOT NULL,
	"game_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"move_count" integer DEFAULT 0 NOT NULL,
	"duration_ms" integer,
	"is_valid" boolean DEFAULT true NOT NULL,
	"path_data" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "records" (
	"id" serial PRIMARY KEY NOT NULL,
	"from_beatmapset_id" integer NOT NULL,
	"to_beatmapset_id" integer NOT NULL,
	"user_id" integer,
	"game_id" integer,
	"record_type" text DEFAULT 'shortest_path' NOT NULL,
	"path_length" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"osu_id" integer NOT NULL,
	"username" text NOT NULL,
	"avatar_url" text,
	"is_admin" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_osu_id_unique" UNIQUE("osu_id")
);
--> statement-breakpoint
ALTER TABLE "daily_attempts" ADD CONSTRAINT "daily_attempts_daily_puzzle_id_daily_puzzles_id_fk" FOREIGN KEY ("daily_puzzle_id") REFERENCES "public"."daily_puzzles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_attempts" ADD CONSTRAINT "daily_attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_attempts" ADD CONSTRAINT "daily_attempts_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_puzzles" ADD CONSTRAINT "daily_puzzles_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lobby_chat" ADD CONSTRAINT "lobby_chat_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lobby_chat" ADD CONSTRAINT "lobby_chat_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paths" ADD CONSTRAINT "paths_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paths" ADD CONSTRAINT "paths_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "records" ADD CONSTRAINT "records_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "records" ADD CONSTRAINT "records_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "catalog_beatmaps_set" ON "catalog"."beatmaps" USING btree ("set_id");--> statement-breakpoint
CREATE INDEX "catalog_owners_user" ON "catalog"."owners" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "catalog_sets_artist" ON "catalog"."sets" USING btree (lower("artist"));--> statement-breakpoint
CREATE INDEX "catalog_sets_title" ON "catalog"."sets" USING btree (lower("title"));--> statement-breakpoint
CREATE INDEX "catalog_sets_source" ON "catalog"."sets" USING btree (lower("source"));--> statement-breakpoint
CREATE INDEX "catalog_sets_tags" ON "catalog"."sets" USING gin (string_to_array(lower("tags"), ' '));--> statement-breakpoint
CREATE INDEX "catalog_sets_words" ON "catalog"."sets" USING gin (regexp_split_to_array(lower(coalesce("artist", '') || ' ' || coalesce("title", '') || ' ' || coalesce("creator", '') || ' ' || coalesce("tags", '')), '[^[:alnum:]]+'));--> statement-breakpoint
CREATE INDEX "catalog_sets_creator" ON "catalog"."sets" USING btree ("creator_id");--> statement-breakpoint
CREATE UNIQUE INDEX "daily_attempts_one_per_user" ON "daily_attempts" USING btree ("daily_puzzle_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "records_unique_connection_type" ON "records" USING btree ("from_beatmapset_id","to_beatmapset_id","record_type");