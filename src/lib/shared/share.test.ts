import { describe, expect, it } from 'vitest';
import { discordText, shareText } from './share.ts';

const share = {
	date: '2026-11-29',
	finished: true,
	moves: 2,
	time: '0:17',
	url: 'https://example.test/daily/2026-11-29'
};

describe('sharing a daily', () => {
	it('leaves the route out of the plain text', () => {
		expect(shareText(share)).toBe(
			'osu! map race daily 2026-11-29: 2 moves, 0:17\nhttps://example.test/daily/2026-11-29'
		);
	});

	it('hides the route in a spoiler that names cannot break out of', () => {
		const text = discordText(share, ['a||b', 'x_y']);
		expect(text.split('\n').at(-1)).toBe('||a\\|\\|b → x\\_y||');
	});
});
