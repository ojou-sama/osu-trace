<script lang="ts">
	import type { BeatmapsetCard } from '#lib/shared/pages.ts';

	/** The two ends of a daily. */
	let { start, end }: { start: BeatmapsetCard; end: BeatmapsetCard } = $props();
</script>

{#each [{ label: 'Start', set: start }, { label: 'Goal', set: end }] as item (item.label)}
	<div class="set">
		<div>{item.label}</div>
		<img src={item.set.cover} alt="" />
		<div>{item.set.artist} - {item.set.title} ({item.set.mapper})</div>
	</div>
{/each}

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
