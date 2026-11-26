import { MAX_CHAT_LENGTH, type ChatMessage } from '#lib/shared/protocol.ts';
import { UserFacingError, type Player } from '../types.ts';

const RATE_WINDOW_MS = 5000;
const RATE_LIMIT = 5;

/** Returns null for empty text. Throws if the player is chatting too fast. */
export function makeChatMessage(player: Player, text: unknown, id: number): ChatMessage | null {
	if (typeof text !== 'string') return null;
	const clean = text.trim().slice(0, MAX_CHAT_LENGTH);
	if (!clean) return null;

	const now = Date.now();
	player.chatTimes = player.chatTimes.filter((time) => now - time < RATE_WINDOW_MS);
	if (player.chatTimes.length >= RATE_LIMIT) throw new UserFacingError('rate_limited', 'Slow down');
	player.chatTimes.push(now);

	return { id, userId: player.id, username: player.username, text: clean, at: now };
}
