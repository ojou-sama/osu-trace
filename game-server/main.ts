// The game server. WebSockets at /ws/<roomId>?token=. At /lobbies, GET lists the public
// lobbies and POST (from the app) makes a new one.
import { timingSafeEqual } from 'node:crypto';
import { createServer, type IncomingMessage } from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import { verifyWsToken, type WsTokenPayload } from '#lib/shared/token.ts';
import { config } from './config.ts';
import * as presence from './game/presence.ts';
import { handleMessage } from './messages.ts';
import { createLobby, findRoom, publicLobbies } from './rooms.ts';
import { kindOf } from './types.ts';

const PING_INTERVAL_MS = 30_000;

function fromApp(req: IncomingMessage): boolean {
	const provided = Buffer.from(String(req.headers['x-game-secret'] ?? ''));
	const expected = Buffer.from(config.gameSecret);
	return provided.length === expected.length && timingSafeEqual(provided, expected);
}

const server = createServer((req, res) => {
	const send = (status: number, body: unknown) => {
		res.writeHead(status, { 'content-type': 'application/json' });
		res.end(JSON.stringify(body));
	};
	if (req.url !== '/lobbies') return send(404, {});
	if (req.method !== 'POST') return send(200, { lobbies: publicLobbies() });
	if (!fromApp(req)) return send(401, {});
	send(200, { code: createLobby() });
});

const sockets = new WebSocketServer({ noServer: true, maxPayload: 8 * 1024 });
const alive = new WeakSet<WebSocket>();

server.on('upgrade', async (req, socket, head) => {
	socket.on('error', () => socket.destroy());
	const url = URL.parse(req.url ?? '', 'http://localhost');
	const roomId = url?.pathname.match(/^\/ws\/([\w-]+)$/)?.[1];
	const user = await verifyWsToken(url?.searchParams.get('token') ?? '', config.sessionSecret);

	sockets.handleUpgrade(req, socket, head, (ws) => connect(ws, roomId ?? '', user));
});

function connect(ws: WebSocket, roomId: string, user: WsTokenPayload | null) {
	ws.on('error', (error) => console.error('socket error', error.message));

	const refuse = (code: string, message: string) => {
		ws.send(JSON.stringify({ t: 'error', code, message }));
		ws.close();
	};
	if (!kindOf(roomId)) return refuse('bad_room', 'Unknown room');
	if (!user) return refuse('unauthorized', 'Please log in again');

	alive.add(ws);
	ws.on('pong', () => alive.add(ws));
	ws.on('message', (data) => void handleMessage(roomId, user.id, ws, data.toString()));
	ws.on('close', () => {
		const room = findRoom(roomId);
		const player = room?.players.get(user.id);
		if (room && player) presence.disconnect(room, player, ws);
	});

	presence.join(roomId, user, ws).catch((error) => {
		console.error(error);
		refuse('internal', 'Something went wrong');
	});
}

// Drops connections that stopped answering, such as a laptop that went to sleep.
setInterval(() => {
	for (const ws of sockets.clients) {
		if (!alive.has(ws)) {
			ws.terminate();
			continue;
		}
		alive.delete(ws);
		ws.ping();
	}
}, PING_INTERVAL_MS);

server.listen(config.port, () => console.log(`game server on port ${config.port}`));
