// Signed tokens that identify the browser to the game server.

export type WsTokenPayload = { id: number; username: string; avatarUrl: string; exp: number };

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
	let binary = '';
	for (const b of bytes) binary += String.fromCharCode(b);
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array {
	const padded = value
		.replace(/-/g, '+')
		.replace(/_/g, '/')
		.padEnd(Math.ceil(value.length / 4) * 4, '=');
	const binary = atob(padded);
	return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function hmacKey(secret: string): Promise<CryptoKey> {
	return crypto.subtle.importKey(
		'raw',
		encoder.encode(secret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign', 'verify']
	);
}

export async function signWsToken(
	payload: Omit<WsTokenPayload, 'exp'>,
	secret: string,
	ttlSeconds = 600
) {
	const body = toBase64Url(
		encoder.encode(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds }))
	);
	const signature = await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(body));
	return `${body}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifyWsToken(token: string, secret: string): Promise<WsTokenPayload | null> {
	const [body, signature] = token.split('.');
	if (!body || !signature) return null;

	try {
		const valid = await crypto.subtle.verify(
			'HMAC',
			await hmacKey(secret),
			fromBase64Url(signature) as BufferSource,
			encoder.encode(body)
		);
		if (!valid) return null;

		const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as WsTokenPayload;
		if (typeof payload.id !== 'number' || typeof payload.exp !== 'number') return null;
		if (payload.exp < Math.floor(Date.now() / 1000)) return null;
		return payload;
	} catch {
		return null;
	}
}
