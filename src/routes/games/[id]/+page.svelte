<script lang="ts">
	import GameRoom from '#lib/components/game/GameRoom.svelte';

	let { data } = $props();
</script>

<h1>Lobby</h1>
<p>Lobby ID: <code>{data.roomId.replace('lobby-', '')}</code></p>

{#key data.roomId}
	<GameRoom kind="lobby" roomId={data.roomId} userId={data.userId} gameUrl={data.gameUrl} />
{/key}
