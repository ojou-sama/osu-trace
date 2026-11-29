<script lang="ts">
	import type { PastDaily } from '#lib/server/game/daily.ts';
	import Panel from '../layout/Panel.svelte';

	let { dailies, current }: { dailies: PastDaily[]; current: string } = $props();
</script>

<Panel title="Past dailies">
	<ul class="plain">
		{#each dailies as daily (daily.date)}
			<li>
				<a href={`/daily/${daily.date}`} aria-current={daily.date === current ? 'page' : undefined}>
					<span>{daily.date}</span>
					<span class="maps">{daily.start.title} &rarr; {daily.end.title}</span>
					<span>{daily.status}</span>
				</a>
			</li>
		{:else}
			<li>No past dailies yet.</li>
		{/each}
	</ul>
</Panel>

<style>
	a {
		display: grid;
		grid-template-columns: 7rem 1fr auto;
		gap: 0.75rem;
		padding: 0.4rem 0;
		border-bottom: 1px solid var(--border);
		color: inherit;
		text-decoration: none;
	}
	a[aria-current='page'] {
		font-weight: 600;
	}
	.maps {
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
</style>
