<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { GameConnection } from '#lib/game/connection.svelte.ts';
	import { watchIdle } from '#lib/game/idle.ts';
	import type { RoomKind } from '#lib/shared/protocol.ts';
	import Columns from '../layout/Columns.svelte';
	import Panel from '../layout/Panel.svelte';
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
		onrecorded
	}: {
		gameUrl: string;
		roomId: string;
		userId: number;
		kind: RoomKind;
		/** Called once a daily result has been saved. */
		onrecorded?: () => void;
	} = $props();

	// The room never changes: pages remount this component instead.
	// svelte-ignore state_referenced_locally
	const conn = new GameConnection({ url: gameUrl, room: roomId });
	onDestroy(() => conn.leave());

	onMount(() =>
		watchIdle(() => {
			if (conn.fatal) return;
			const message = 'You have been disconnected due to idle';
			conn.leaveIdle(message);
			alert(message);
		})
	);

	const room = $derived(conn.room);
	const isHost = $derived(room?.hostId === userId);
	const me = $derived(room?.players.find((p) => p.id === userId) ?? null);

	// A path id means the round has been stored.
	$effect(() => {
		if (kind === 'daily' && me?.pathId != null) onrecorded?.();
	});
</script>

{#if conn.fatal}
	<section>
		<p><strong>{conn.fatal.message}</strong></p>
		{#if conn.fatal.code === 'already_in_game'}
			<p>Finish or leave your other game first, then reload this page.</p>
		{:else if conn.fatal.code === 'no_room'}
			<p><a href="/">Return home</a></p>
		{:else if conn.fatal.code === 'idle'}
			<p>Reload the page to join again.</p>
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

	{#snippet main()}
		{#if room.phase === 'lobby'}
			<LobbyPanel {conn} {room} {me} {isHost} {kind} />
		{:else if room.phase === 'playing'}
			<RoundPanel {conn} {room} {me} {isHost} {kind} />
		{:else}
			<ResultsPanel {conn} {room} {me} {isHost} {kind} />
		{/if}
	{/snippet}
	{#snippet side()}
		<Panel>
			<PlayerList {conn} {room} {userId} {isHost} />
			<Chat {conn} {room} />
		</Panel>
	{/snippet}

	<Columns {main} side={kind === 'lobby' ? side : undefined} stickySide />
{/if}
