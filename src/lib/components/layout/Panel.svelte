<script lang="ts">
	import type { Snippet } from 'svelte';

	/** A bordered box, with an optional heading. */
	let { title, children }: { title?: string; children: Snippet } = $props();
</script>

<section class="panel">
	{#if title}<h2>{title}</h2>{/if}
	{@render children()}
</section>

<style>
	.panel {
		border: 1px solid var(--border);
		padding: 0.75rem;
		margin-bottom: var(--gap);
	}
	h2 {
		margin: 0 0 0.75rem;
		font-size: 1.1rem;
	}
</style>
