<script lang="ts">
	import { onDestroy } from 'svelte';
	import { GameConnection } from '#lib/game/connection.svelte.ts';
	import type { RoomKind } from '#lib/shared/protocol.ts';
	import Chat from './Chat.svelte';
	import LobbyPanel from './LobbyPanel.svelte';
	import PlayerList from './PlayerList.svelte';
	import ResultsPanel from './ResultsPanel.svelte';
	import RoundPanel from './RoundPanel.svelte';

	let {
		gameUrl,
		roomId,
		userId,
		kind,
		puzzleDate = null
	}: {
		gameUrl: string;
		roomId: string;
		userId: number;
		kind: RoomKind;
		puzzleDate?: string | null;
	} = $props();

	// The room never changes: pages remount this component instead.
	// svelte-ignore state_referenced_locally
	const conn = new GameConnection({ url: gameUrl, room: roomId });
	onDestroy(() => conn.leave());

	const room = $derived(conn.room);
	const isHost = $derived(room?.hostId === userId);
	const me = $derived(room?.players.find((p) => p.id === userId) ?? null);
</script>

{#if conn.fatal}
	<section>
		<p><strong>{conn.fatal.message}</strong></p>
		{#if conn.fatal.code === 'already_in_game'}
			<p>Finish or leave your other game first, then reload this page.</p>
		{/if}
	</section>
{:else if !room}
	<p>{conn.connected ? 'Joining...' : 'Connecting...'}</p>
{:else}
	{#if !conn.connected}
		<p>Connection lost, reconnecting...</p>
	{/if}
	{#if conn.error}
		<p role="alert">{conn.error.message}</p>
	{/if}

	<div class="layout">
		<section class="main">
			{#if room.phase === 'lobby'}
				<LobbyPanel {conn} {room} {me} {isHost} {kind} />
			{:else if room.phase === 'playing'}
				<RoundPanel {conn} {room} {me} {isHost} {kind} />
			{:else}
				<ResultsPanel {conn} {room} {me} {isHost} {kind} {puzzleDate} />
			{/if}
		</section>

		{#if kind === 'lobby'}
			<aside class="side">
				<PlayerList {conn} {room} {userId} {isHost} />
				<Chat {conn} {room} />
			</aside>
		{/if}
	</div>
{/if}

<style>
	.layout {
		display: flex;
		gap: 1rem;
		align-items: flex-start;
	}
	.main {
		flex: 1;
		min-width: 0;
	}
	.side {
		position: sticky;
		top: 0.5rem;
		max-height: calc(100vh - 1rem);
		overflow-y: auto;
		width: 18rem;
		border: 1px solid #ccc;
		padding: 0.75rem;
	}
</style>
