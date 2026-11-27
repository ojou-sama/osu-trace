<script lang="ts">
	import type { LobbyInfo } from '#lib/shared/protocol.ts';
	import Panel from '../layout/Panel.svelte';

	let { lobby }: { lobby: LobbyInfo } = $props();

	const hostName = $derived(lobby.players.find((player) => player.isHost)?.username ?? '?');
	const phase = $derived(
		lobby.phase === 'lobby' ? 'waiting' : lobby.phase === 'playing' ? 'playing' : 'between rounds'
	);
</script>

<Panel>
	<a href={`/games/${lobby.roomId.replace('lobby-', '')}`}><strong>{hostName}'s lobby</strong></a>
	<div>
		{lobby.players.length}
		{lobby.players.length === 1 ? 'player' : 'players'} &middot; {phase} &middot;
		{lobby.rounds}
		{lobby.rounds === 1 ? 'round' : 'rounds'}
	</div>
	<ul class="plain row">
		{#each lobby.players as player (player.id)}
			<li>
				<img
					class="avatar"
					src={player.avatarUrl}
					alt={player.username}
					title={player.username}
					width={player.isHost ? 48 : 28}
					height={player.isHost ? 48 : 28}
				/>
			</li>
		{/each}
	</ul>
</Panel>

<style>
	ul {
		margin-top: 0.5rem;
		align-items: flex-end;
	}
	img {
		display: block;
		object-fit: cover;
		border: 1px solid var(--border);
	}
</style>
