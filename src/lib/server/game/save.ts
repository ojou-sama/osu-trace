import { db } from '#lib/server/db/index.ts';
import { dailyAttempts, games, lobbyChat, paths } from '#lib/server/db/schema.ts';
import { upsertUser } from '#lib/server/auth/users.ts';
import type { FinishedGame, SavedGame } from '#lib/shared/protocol.ts';

/** Stores a game, every player's path and the chat. */
export async function saveGame(game: FinishedGame): Promise<SavedGame> {
	const userIds = new Map<number, number>();
	for (const { osuId, username, avatarUrl } of game.players) {
		userIds.set(osuId, await upsertUser({ id: osuId, username, avatarUrl }));
	}

	return db.transaction(async (tx) => {
		const [{ id: gameId }] = await tx
			.insert(games)
			.values({
				mode: game.kind,
				status: 'ended',
				startBeatmapsetId: game.startId,
				endBeatmapsetId: game.endId,
				startedAt: new Date(game.startedAt),
				endedAt: new Date(game.endedAt),
				createdByUserId: userIds.get(game.players[0]?.osuId) ?? null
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

		const chatRows = game.chat
			.filter((message) => userIds.has(message.osuId))
			.map((message) => ({
				gameId,
				userId: userIds.get(message.osuId)!,
				message: message.text,
				createdAt: new Date(message.at)
			}));
		if (chatRows.length) await tx.insert(lobbyChat).values(chatRows);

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
		}

		return { gameId, pathIds };
	});
}
