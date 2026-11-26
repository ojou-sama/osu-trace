import { describe, expect, it } from 'vitest';
import { signWsToken, verifyWsToken } from './token';

describe('ws tokens', () => {
	const user = { id: 7, username: 'x', avatarUrl: 'y' };

	it('verifies a fresh token and rejects tampering or a wrong secret', async () => {
		const token = await signWsToken(user, 'secret');
		expect((await verifyWsToken(token, 'secret'))?.id).toBe(7);
		expect(await verifyWsToken(token, 'other')).toBeNull();
		const tampered = (token.startsWith('A') ? 'B' : 'A') + token.slice(1);
		expect(await verifyWsToken(tampered, 'secret')).toBeNull();
	});

	it('rejects expired tokens', async () => {
		const token = await signWsToken(user, 'secret', -10);
		expect(await verifyWsToken(token, 'secret')).toBeNull();
	});
});
