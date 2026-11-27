<script lang="ts">
	import type { LobbyInfo } from '#lib/shared/protocol.ts';
	import Panel from '../layout/Panel.svelte';
	import LobbyCard from './LobbyCard.svelte';

	/** Null when the game server cannot be reached. */
	let { lobbies }: { lobbies: LobbyInfo[] | null } = $props();
</script>

<Panel title="Public lobbies">
	{#if lobbies === null}
		<p>Could not reach the game server.</p>
	{:else}
		{#each lobbies as lobby (lobby.roomId)}
			<LobbyCard {lobby} />
		{:else}
			<p>No public lobbies right now.</p>
		{/each}
	{/if}
	<a href="/" data-sveltekit-reload>Refresh</a>
</Panel>
