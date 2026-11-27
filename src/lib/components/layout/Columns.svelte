<script lang="ts">
	import type { Snippet } from 'svelte';

	/** A wide main column with a narrow one on the right. They stack on small screens. */
	let {
		main,
		side,
		stickySide = false
	}: { main: Snippet; side?: Snippet; stickySide?: boolean } = $props();
</script>

<div class="columns">
	<div class="main">{@render main()}</div>
	{#if side}
		<aside class="side" class:sticky={stickySide}>{@render side()}</aside>
	{/if}
</div>

<style>
	.columns {
		display: flex;
		gap: var(--gap);
		align-items: flex-start;
	}
	.main {
		flex: 1;
		min-width: 0;
	}
	.side {
		width: 18rem;
		flex-shrink: 0;
	}
	.sticky {
		position: sticky;
		top: 0.5rem;
		max-height: calc(100vh - 1rem);
		overflow-y: auto;
	}
	@media (max-width: 740px) {
		.columns {
			flex-direction: column;
			align-items: stretch;
		}
		.side {
			width: auto;
		}
		.sticky {
			position: static;
			max-height: none;
		}
	}
</style>
