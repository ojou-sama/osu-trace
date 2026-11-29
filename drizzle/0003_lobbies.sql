-- Old chat belonged to single rounds, with no lobby to move it to.
DELETE FROM "lobby_chat";--> statement-breakpoint
CREATE TABLE "lobbies" (
	"id" uuid PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "matches" (
	"id" uuid PRIMARY KEY NOT NULL,
	"lobby_id" uuid NOT NULL,
	"round_count" integer NOT NULL,
	"scoring" text NOT NULL,
	"time_limit" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "match_id" uuid;--> statement-breakpoint
ALTER TABLE "games" ADD COLUMN "round_number" integer;--> statement-breakpoint
ALTER TABLE "lobby_chat" ADD COLUMN "lobby_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_lobby_id_lobbies_id_fk" FOREIGN KEY ("lobby_id") REFERENCES "public"."lobbies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "matches_lobby" ON "matches" USING btree ("lobby_id");--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lobby_chat" ADD CONSTRAINT "lobby_chat_lobby_id_lobbies_id_fk" FOREIGN KEY ("lobby_id") REFERENCES "public"."lobbies"("id") ON DELETE cascade ON UPDATE no action;