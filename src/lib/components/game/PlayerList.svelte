<script lang="ts">
	import type { GameConnection } from '#lib/game/connection.svelte.ts';
	import type { RoomState } from '#lib/shared/protocol.ts';

	let {
		conn,
		room,
		userId,
		isHost
	}: { conn: GameConnection; room: RoomState; userId: number; isHost: boolean } = $props();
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
			{#if isHost && player.id !== userId}
				<button type="button" onclick={() => conn.send({ t: 'transfer', userId: player.id })}>
					Make host
				</button>
			{/if}
		</li>
	{/each}
</ul>
