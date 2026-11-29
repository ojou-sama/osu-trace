// The text a player copies to share a finished daily.

export type DailyShare = {
	date: string;
	finished: boolean;
	moves: number;
	time: string;
	url: string;
};

/** The result and a link, without the route taken. */
export function shareText({ date, finished, moves, time, url }: DailyShare): string {
	const count = `${moves} ${moves === 1 ? 'move' : 'moves'}`;
	const result = finished ? `${count}, ${time}` : `gave up after ${count}`;
	return `osu! WikiGame daily ${date}: ${result}\n${url}`;
}

/** Stops names from being read as Discord formatting, which could also end the spoiler. */
const escapeMarkdown = (text: string) => text.replace(/[\\*_~`|]/g, '\\$&');

/** The same, followed by the route behind a Discord spoiler. */
export function discordText(share: DailyShare, route: string[]): string {
	return `${shareText(share)}\n||${route.map(escapeMarkdown).join(' → ')}||`;
}
