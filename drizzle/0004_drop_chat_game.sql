ALTER TABLE "lobby_chat" DROP CONSTRAINT "lobby_chat_game_id_games_id_fk";
--> statement-breakpoint
ALTER TABLE "lobby_chat" DROP COLUMN "game_id";