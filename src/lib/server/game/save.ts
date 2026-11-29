import { and, eq, inArray } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import {
	dailyAttempts,
	dailyRuns,
	games,
	lobbies,
	lobbyChat,
	matches,
	paths,
	users
} from '#lib/server/db/schema.ts';
import { upsertUser } from '#lib/server/auth/users.ts';
import type { ChatLine, FinishedGame, SavedGame } from '#lib/shared/protocol.ts';

type Database = Pick<typeof db, 'select' | 'insert'>;

/** Stores chat for a lobby. Dropped if the lobby never played a round. */
export async function saveChat(lobbyId: string, chat: ChatLine[], database: Database = db) {
	if (chat.length === 0) return;
	const [lobby] = await database
		.select({ id: lobbies.id })
		.from(lobbies)
		.where(eq(lobbies.id, lobbyId));
	if (!lobby) return;

	// Everyone who chatted has logged in, so is a user already.
	const senders = await database
		.select({ id: users.id, osuId: users.osuId })
		.from(users)
		.where(
			inArray(
				users.osuId,
				chat.map((line) => line.osuId)
			)
		);
	const userIds = new Map(senders.map((user) => [user.osuId, user.id]));

	await database.insert(lobbyChat).values(
		chat.map((line) => ({
			lobbyId,
			userId: userIds.get(line.osuId) ?? null,
			message: line.text,
			createdAt: new Date(line.at)
		}))
	);
}

/** Stores a round, every player's path and the chat. */
export async function saveGame(game: FinishedGame): Promise<SavedGame> {
	const userIds = new Map<number, number>();
	for (const { osuId, username, avatarUrl } of game.players) {
		userIds.set(osuId, await upsertUser({ id: osuId, username, avatarUrl }));
	}

	return db.transaction(async (tx) => {
		const { match } = game;
		if (match) {
			await tx
				.insert(lobbies)
				.values({ id: match.lobbyId, code: match.code })
				.onConflictDoNothing();
			await tx
				.insert(matches)
				.values({
					id: match.matchId,
					lobbyId: match.lobbyId,
					roundCount: match.roundCount,
					scoring: match.scoring,
					timeLimit: match.timeLimit
				})
				.onConflictDoNothing();
		}

		const [{ id: gameId }] = await tx
			.insert(games)
			.values({
				mode: game.kind,
				status: 'ended',
				startBeatmapsetId: game.startId,
				endBeatmapsetId: game.endId,
				startedAt: new Date(game.startedAt),
				endedAt: new Date(game.endedAt),
				createdByUserId: userIds.get(game.players[0]?.osuId) ?? null,
				matchId: match?.matchId ?? null,
				roundNumber: match?.round ?? null
			})
			.returning({ id: games.id });

		const pathIds: SavedGame['pathIds'] = {};
		if (game.players.length) {
			const saved = await tx
				.insert(paths)
				.values(
					game.players.map((player) => ({
						gameId,
						userId: userIds.get(player.osuId)!,
						moveCount: player.moves,
						durationMs: player.durationMs,
						isValid: player.finished,
						pathData: player.path
					}))
				)
				.returning({ id: paths.id, userId: paths.userId });

			for (const { osuId } of game.players) {
				const row = saved.find((path) => path.userId === userIds.get(osuId));
				if (row) pathIds[osuId] = row.id;
			}
		}

		if (match) await saveChat(match.lobbyId, game.chat, tx);

		if (game.dailyPuzzleId) {
			const [player] = game.players;
			await tx
				.insert(dailyAttempts)
				.values({
					dailyPuzzleId: game.dailyPuzzleId,
					userId: userIds.get(player.osuId)!,
					gameId,
					moveCount: player.moves,
					finished: player.finished
				})
				.onConflictDoNothing();
			await tx
				.delete(dailyRuns)
				.where(
					and(
						eq(dailyRuns.dailyPuzzleId, game.dailyPuzzleId),
						eq(dailyRuns.userId, userIds.get(player.osuId)!)
					)
				);
		}

		return { gameId, pathIds };
	});
}
