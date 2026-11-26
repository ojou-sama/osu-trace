<script lang="ts">
	import type { GameConnection } from '#lib/game/connection.svelte.ts';
	import type { PlayerState, RoomKind, RoomState } from '#lib/shared/protocol.ts';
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
</script>

<RoundHud {conn} {room} {me} {done} />

<p class="row">
	<button type="button" onclick={conn.back} disabled={done || !conn.canBack}>Back (1 move)</button>
	<button type="button" onclick={() => conn.send({ t: 'giveup' })} disabled={done}>Give up</button>
	{#if kind === 'lobby' && isHost}
		<button type="button" onclick={() => conn.send({ t: 'end' })}>End round</button>
	{/if}
</p>

{#if done}
	<p>
		{me?.status === 'finished' ? `You made it in ${me.moves} moves.` : 'You gave up.'}
		{#if kind === 'lobby'}Waiting for the others...{/if}
	</p>
{/if}

{#if conn.view}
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
