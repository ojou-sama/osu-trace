<script lang="ts">
	import type { PageKey } from '#lib/shared/pages.ts';
	import { getNav } from './nav.ts';

	let {
		key,
		label,
		pickable = false
	}: {
		key: PageKey;
		label: string;
		/** Words can be right-clicked into the search. */
		pickable?: boolean;
	} = $props();

	const nav = getNav();

	// Odd entries are words, even entries are what separates them.
	const parts = $derived(pickable ? label.split(/([\p{L}\p{N}]+)/u) : [label]);
</script>

<button type="button" class="link" disabled={nav.disabled} onclick={() => nav.move(key)}>
	{#each parts as part, i (i)}{#if i % 2}<span data-word={part.toLowerCase()}>{part}</span
			>{:else}{part}{/if}{/each}
</button>

<style>
	.link {
		background: none;
		border: none;
		padding: 0;
		font: inherit;
		text-align: left;
		color: blue;
		text-decoration: underline;
		cursor: pointer;
	}
	.link:disabled {
		color: inherit;
		text-decoration: none;
		cursor: default;
	}
</style>
