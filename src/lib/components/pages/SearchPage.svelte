<script lang="ts">
	import type { SearchView } from '#lib/shared/pages.ts';
	import { getNav } from './nav.ts';
	import SetCard from './SetCard.svelte';

	let {
		view,
		loadingMore,
		onmore
	}: { view: SearchView; loadingMore: boolean; onmore: () => void } = $props();

	const nav = getNav();
</script>

<p>Showing {view.results.length} of {view.total} results</p>
{#if view.results.length === 0}
	<p>No results. Use back.</p>
{/if}
<ul class="plain">
	{#each view.results as set (set.key)}
		<SetCard {set} />
	{/each}
</ul>
{#if view.cursor}
	<p>
		<button type="button" onclick={onmore} disabled={nav.disabled || loadingMore}>
			{loadingMore ? 'Loading...' : 'Load more'}
		</button>
	</p>
{/if}
