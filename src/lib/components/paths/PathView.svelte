<script lang="ts">
	import type { PathStep } from '#lib/shared/protocol.ts';
	import FavoriteStar from './FavoriteStar.svelte';
	import PathSteps from './PathSteps.svelte';

	/** A collapsible path. `favoriteId` adds the star, for the viewer's own paths. */
	let {
		steps,
		favoriteId = null,
		favorited
	}: { steps: PathStep[]; favoriteId?: number | null; favorited?: boolean } = $props();
</script>

<div class="path">
	<details>
		<summary>Path ({steps.length - 1} moves)</summary>
		<PathSteps {steps} />
	</details>
	{#if favoriteId !== null}
		{#key favoriteId}
			<FavoriteStar pathId={favoriteId} initial={favorited} />
		{/key}
	{/if}
</div>

<style>
	.path {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
	}
</style>
