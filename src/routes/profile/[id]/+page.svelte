<script lang="ts">
	import Panel from '#lib/components/layout/Panel.svelte';
	import PathCard from '#lib/components/paths/PathCard.svelte';
	import RecentLobbies from '#lib/components/paths/RecentLobbies.svelte';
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

<Panel title="Recent lobbies">
	<p>
		<small>
			Lobby games are removed after {RETENTION_DAYS} days.
			{#if data.isOwn}Press the star to keep a path.{/if}
		</small>
	</p>
	<RecentLobbies lobbies={data.lobbies} isOwn={data.isOwn} />
</Panel>
