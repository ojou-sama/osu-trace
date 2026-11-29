CREATE TABLE "daily_runs" (
	"daily_puzzle_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"state" jsonb NOT NULL,
	CONSTRAINT "daily_runs_daily_puzzle_id_user_id_pk" PRIMARY KEY("daily_puzzle_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "daily_runs" ADD CONSTRAINT "daily_runs_daily_puzzle_id_daily_puzzles_id_fk" FOREIGN KEY ("daily_puzzle_id") REFERENCES "public"."daily_puzzles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_runs" ADD CONSTRAINT "daily_runs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;