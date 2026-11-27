<script lang="ts">
	import type { GameConnection } from '#lib/game/connection.svelte.ts';
	import {
		MAX_MOVES,
		type PlayerState,
		type RoomKind,
		type RoomState
	} from '#lib/shared/protocol.ts';
	import PageViewer from '../pages/PageViewer.svelte';
	import RoundHud from './RoundHud.svelte';

	let {
		conn,
		room,
		me,
		isHost,
		kind
	}: {
		conn: GameConnection;
		room: RoomState;
		me: PlayerState | null;
		isHost: boolean;
		kind: RoomKind;
	} = $props();

	const done = $derived(me?.status === 'finished' || me?.status === 'gaveup');
	const watchedName = $derived(
		room.players.find((player) => player.id === conn.watchingId)?.username ?? '?'
	);
</script>

<div class="top">
	<RoundHud {conn} {room} {me} {done} />

	<p class="row">
		<button type="button" onclick={conn.back} disabled={done || !conn.canBack}>
			Back (1 move)
		</button>
		<button type="button" onclick={() => conn.send({ t: 'giveup' })} disabled={done}>
			Give up
		</button>
		{#if kind === 'lobby' && isHost}
			<button type="button" onclick={() => conn.send({ t: 'end' })}>End round</button>
		{/if}
	</p>
</div>

{#if done}
	<p>
		{#if me?.status === 'finished'}
			You made it in {me.moves} moves.
		{:else if me && me.moves >= MAX_MOVES}
			You reached the {MAX_MOVES} move limit.
		{:else}
			You gave up.
		{/if}
		{#if kind === 'lobby'}Waiting for the others...{/if}
	</p>
{/if}

{#if conn.watchingId !== null}
	<p class="row">
		<span>
			Spectating <strong>{watchedName}</strong>
			{#if conn.watched}({conn.watched.moves} moves){/if}
		</span>
		<button type="button" onclick={() => conn.spectate(null)}>Stop spectating</button>
	</p>
{/if}

{#if conn.watched}
	<!-- Read only. -->
	<PageViewer
		view={conn.watched.view}
		disabled
		onmove={() => {}}
		onmore={() => {}}
		onexact={() => {}}
	/>
{:else if conn.view}
	<PageViewer
		view={conn.view}
		disabled={done}
		loadingMore={conn.loadingMore}
		onmove={conn.move}
		onmore={conn.more}
		onexact={conn.setExact}
	/>
{:else}
	<p>Loading page...</p>
{/if}

<style>
	.top {
		position: sticky;
		top: 0;
		z-index: 1;
		/* The page's background, so content does not show through. */
		background: var(--bg);
		padding-top: 0.5rem;
	}
	.top p {
		margin: 0;
		padding-bottom: 0.5rem;
	}
</style>
