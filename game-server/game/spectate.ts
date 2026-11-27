// Watching another player after finishing a round.
import { isDone } from '#lib/shared/engine.ts';
import type { Room } from '../room.ts';
import { UserFacingError, type Player } from '../types.ts';

export function spectate(room: Room, player: Player, userId: number | null) {
	if (userId === null) {
		player.watching = null;
		return;
	}
	if (room.kind !== 'lobby' || room.phase !== 'playing') return;
	// Only once done, so watching cannot show anyone the way.
	if (!player.progress || !isDone(player.progress)) {
		throw new UserFacingError('not_done', 'Finish your round first');
	}
	if (userId === player.id || !room.players.get(userId)?.progress) return;

	player.watching = userId;
	room.sendWatched(player);
}
