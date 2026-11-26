<script lang="ts">
	import type { SearchView } from '#lib/shared/pages.ts';
	import { getNav } from './nav.ts';
	import SetCard from './SetCard.svelte';

	let {
		view,
		loadingMore,
		onmore,
		onexact
	}: {
		view: SearchView;
		loadingMore: boolean;
		onmore: () => void;
		onexact: (exact: boolean) => void;
	} = $props();

	const nav = getNav();
</script>

{#if view.field !== 'words'}
	<label>
		<input
			type="checkbox"
			checked={view.exact}
			disabled={nav.disabled}
			onchange={(event) => onexact(event.currentTarget.checked)}
		/>
		Exact {view.field} match
	</label>
{/if}
<p>Showing {view.results.length} of {view.total} results</p>
{#if view.results.length === 0}
	<p>No results. Use back.</p>
{/if}
<ul class="plain">
	{#each view.results as set (set.key)}
		<SetCard {set} page={view.key} />
	{/each}
</ul>
{#if view.cursor}
	<p>
		<button type="button" onclick={onmore} disabled={nav.disabled || loadingMore}>
			{loadingMore ? 'Loading...' : 'Load more (1 move)'}
		</button>
	</p>
{/if}
