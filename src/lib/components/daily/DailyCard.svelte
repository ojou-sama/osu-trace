<script lang="ts">
	import { formatHoursMinutes } from '#lib/game/format.ts';
	import type { DailySummary } from '#lib/server/game/daily.ts';
	import Panel from '../layout/Panel.svelte';

	let { daily, resetsInMs }: { daily: DailySummary | 'unavailable' | null; resetsInMs: number } =
		$props();
</script>

<Panel title="Today's daily">
	{#if daily === 'unavailable'}
		<p>Could not load today's daily.</p>
	{:else if daily === null}
		<p>There is no daily puzzle today.</p>
	{:else}
		{#each [{ label: 'Start', set: daily.start }, { label: 'Goal', set: daily.end }] as item (item.label)}
			<div class="set">
				<div>{item.label}</div>
				<img src={item.set.cover} alt="" />
				<div>{item.set.artist} - {item.set.title} ({item.set.mapper})</div>
			</div>
		{/each}

		{#if daily.result}
			<p>
				{daily.result.finished
					? `You finished in ${daily.result.moveCount} moves.`
					: `You did not finish (${daily.result.moveCount} moves).`}
			</p>
		{:else}
			<p><a href="/daily">Play today's daily</a></p>
		{/if}
	{/if}
	<!-- Worked out when the page loaded; it does not count down. -->
	<small>Resets in {formatHoursMinutes(resetsInMs)}</small>
</Panel>

<style>
	.set {
		margin-bottom: 0.75rem;
	}
	img {
		display: block;
		width: 100%;
		height: 56px;
		object-fit: cover;
		border: 1px solid var(--border);
	}
</style>
