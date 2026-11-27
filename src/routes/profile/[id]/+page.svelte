<script lang="ts">
	import Panel from '#lib/components/layout/Panel.svelte';
	import PathCard from '#lib/components/paths/PathCard.svelte';
	import { RETENTION_DAYS } from '#lib/shared/retention.ts';

	let { data } = $props();
</script>

<h1>{data.username}</h1>

<Panel title="Favorite paths">
	{#each data.favorites as path (path.id)}
		<PathCard {path} isOwn={data.isOwn} />
	{:else}
		<p>
			No favorite paths yet.
			{#if data.isOwn}Press the star next to your path after a round.{/if}
		</p>
	{/each}
</Panel>

<Panel title="Recent games">
	<p>
		<small>
			Lobby games are removed after {RETENTION_DAYS} days.
			{#if data.isOwn}Press the star to keep a path.{/if}
		</small>
	</p>
	{#each data.recent as path (path.id)}
		<PathCard {path} isOwn={data.isOwn} />
	{:else}
		<p>No recent games.</p>
	{/each}
</Panel>
