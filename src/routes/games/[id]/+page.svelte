<script lang="ts">
	import GameRoom from '#lib/components/game/GameRoom.svelte';

	let { data } = $props();
</script>

<h1>Lobby</h1>

{#if data.roomId}
	<p>Lobby code: <code>{data.roomId.replace('lobby-', '').toUpperCase()}</code></p>

	{#key data.roomId}
		<GameRoom kind="lobby" roomId={data.roomId} userId={data.userId} gameUrl={data.gameUrl} />
	{/key}
{:else}
	<p><strong>This room doesn't exist.</strong></p>
	<p><a href="/">Return home</a></p>
{/if}
