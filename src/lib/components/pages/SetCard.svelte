<script lang="ts">
	import type { BeatmapsetCard } from '#lib/shared/pages.ts';
	import PageLink from './PageLink.svelte';

	let { set }: { set: BeatmapsetCard } = $props();
</script>

<li class="card">
	<img src={set.cover} alt="" width="120" height="40" loading="lazy" />
	<div>
		<PageLink key={set.key} label={`${set.artist} - ${set.title}`} />
		<div>mapped by {set.mapper}</div>
	</div>
</li>

<style>
	.card {
		display: flex;
		gap: 0.75rem;
		padding: 0.25rem 0;
	}
	img {
		flex-shrink: 0;
	}
	div {
		min-width: 0;
	}
</style>
