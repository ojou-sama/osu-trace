<script lang="ts">
	import type { GameConnection } from '#lib/game/connection.svelte.ts';
	import type { RoomState } from '#lib/shared/protocol.ts';

	let {
		conn,
		room,
		userId,
		isHost
	}: { conn: GameConnection; room: RoomState; userId: number; isHost: boolean } = $props();

	// Others can be watched once the viewer is done with the round.
	const canSpectate = $derived(
		room.phase === 'playing' &&
			room.players.some(
				(p) => p.id === userId && (p.status === 'finished' || p.status === 'gaveup')
			)
	);

	function kick(player: { id: number; username: string }) {
		if (!confirm(`Kick ${player.username}? They will not be able to rejoin this lobby.`)) return;
		conn.send({ t: 'kick', userId: player.id });
	}
</script>

<h3>Players ({room.players.length})</h3>
<ul class="plain">
	{#each room.players as player (player.id)}
		<li>
			{player.username}
			{#if player.id === room.hostId}(host){/if}
			{#if !player.connected}(away){/if}
			{#if player.ready}(ready){/if}
			{#if room.phase !== 'lobby'}
				- {player.moves} moves, {player.status}
			{/if}
			{#if canSpectate && player.id !== userId && player.status !== 'waiting'}
				{@const watching = conn.watchingId === player.id}
				<button
					type="button"
					aria-pressed={watching}
					onclick={() => conn.spectate(watching ? null : player.id)}
				>
					{watching ? 'Stop spectating' : 'Spectate'}
				</button>
			{/if}
			{#if isHost && player.id !== userId}
				<button type="button" onclick={() => conn.send({ t: 'transfer', userId: player.id })}>
					Make host
				</button>
				<button type="button" onclick={() => kick(player)}>Kick</button>
			{/if}
		</li>
	{/each}
</ul>
