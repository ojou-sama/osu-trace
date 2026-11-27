<script lang="ts">
	import Panel from '#lib/components/layout/Panel.svelte';
	import FavoritePathCard from '#lib/components/paths/FavoritePathCard.svelte';

	let { data } = $props();
</script>

<h1>{data.username}</h1>

<Panel title="Favorite paths">
	{#each data.favorites as path (path.id)}
		<FavoritePathCard {path} isOwn={data.isOwn} />
	{:else}
		<p>
			No favorite paths yet.
			{#if data.isOwn}Press the star next to your path after a round.{/if}
		</p>
	{/each}
</Panel>
