<script lang="ts">
	import { formatHoursMinutes } from '#lib/game/format.ts';
	import type { DailySummary } from '#lib/server/game/daily.ts';
	import Panel from '../layout/Panel.svelte';
	import DailyMaps from './DailyMaps.svelte';

	let { daily, resetsInMs }: { daily: DailySummary | 'unavailable' | null; resetsInMs: number } =
		$props();
</script>

<Panel title="Today's daily">
	{#if daily === 'unavailable'}
		<p>Could not load today's daily.</p>
	{:else if daily === null}
		<p>There is no daily puzzle today.</p>
	{:else}
		<DailyMaps start={daily.start} end={daily.end} />

		{#if daily.result}
			<p>
				{daily.result.finished
					? `You finished in ${daily.result.moveCount} moves.`
					: `You did not finish (${daily.result.moveCount} moves).`}
				<a href="/daily">See your result</a>
			</p>
		{:else}
			<p><a href="/daily">Play today's daily</a></p>
		{/if}
	{/if}
	<!-- Worked out when the page loaded; it does not count down. -->
	<small>Resets in {formatHoursMinutes(resetsInMs)}</small>
</Panel>
