<script lang="ts">
	import GameRoom from '#lib/components/game/GameRoom.svelte';

	let { data } = $props();
</script>

<h1>Daily</h1>

{#if data.state === 'none'}
	<p>There is no daily puzzle today.</p>
{:else if data.state === 'played'}
	<p>
		You already played the daily for {data.date}:
		{data.finished
			? `you finished in ${data.moveCount} moves.`
			: `you gave up after ${data.moveCount} moves.`}
		Come back tomorrow.
	</p>
{:else}
	<p>
		Puzzle for {data.date}. Finish or give up to record your result; leaving early does not count.
	</p>
	<GameRoom
		kind="daily"
		roomId={`daily-${data.userId}`}
		userId={data.userId}
		gameUrl={data.gameUrl}
		puzzleDate={data.date}
	/>
{/if}
