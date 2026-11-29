<script lang="ts">
	import type { GameConnection } from '#lib/game/connection.svelte.ts';
	import { formatTime } from '#lib/game/format.ts';
	import type { PlayerState, RoomKind, RoomState } from '#lib/shared/protocol.ts';
	import PathView from '../paths/PathView.svelte';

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

	const hasNextRound = $derived(room.round < room.roundCount);
	const here = $derived(room.players.filter((player) => player.connected));
	const ready = $derived(here.filter((player) => player.ready).length);
	const readyCount = $derived(`${ready}/${here.length}`);
	const nextLabel = $derived(ready < here.length ? 'Force start' : 'Next round');

	let starting = $state(false);
	$effect(() => {
		if (conn.error) starting = false;
	});

	function startNextRound() {
		starting = true;
		conn.send({ t: 'start' });
	}
</script>

<h2>
	Results
	{#if room.roundCount > 1}(round {room.round} of {room.roundCount}){/if}
</h2>
<p>Ranked by {room.settings.scoring === 'time' ? 'fastest time' : 'fewest clicks'}</p>
<p>
	{room.start?.artist} - {room.start?.title} ({room.start?.mapper}) &rarr;
	{room.end?.artist} - {room.end?.title} ({room.end?.mapper})
</p>

<ol>
	{#each room.players as player (player.id)}
		<li>
			<strong>{player.username}</strong>:
			{player.status === 'finished'
				? `${player.moves} moves, ${formatTime(player.timeMs)}`
				: 'did not finish'}
			{#if player.path}
				<PathView steps={player.path} favoriteId={player.id === me?.id ? player.pathId : null} />
			{/if}
		</li>
	{/each}
</ol>

{#if kind === 'daily'}
	<!-- Only seen if the result could not be saved. -->
	<p>Your result could not be saved. Reload the page to try again.</p>
{:else if hasNextRound}
	<p>The next round starts when everyone is ready.</p>
	<p class="row">
		<button type="button" onclick={() => conn.send({ t: 'ready', ready: !me?.ready })}>
			{me?.ready ? 'Unready' : 'Ready'}
		</button>
		{#if isHost}
			<button type="button" onclick={startNextRound} disabled={starting}>
				{starting ? 'Starting...' : `${nextLabel} (${readyCount})`}
			</button>
			<button type="button" onclick={() => conn.send({ t: 'lobby' })}>End game</button>
		{:else}
			<span>{readyCount} ready</span>
		{/if}
	</p>
{:else if isHost}
	<button type="button" onclick={() => conn.send({ t: 'lobby' })}>Back to lobby</button>
{:else}
	<p>Waiting for the host to return to the lobby...</p>
{/if}
