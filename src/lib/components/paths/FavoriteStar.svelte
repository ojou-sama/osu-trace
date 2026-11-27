<script lang="ts">
	import { onMount } from 'svelte';

	/** Favorites one of the player's own paths. Without `initial`, the current value is fetched. */
	let { pathId, initial }: { pathId: number; initial?: boolean } = $props();

	// Null until known.
	// svelte-ignore state_referenced_locally
	let favorite = $state<boolean | null>(initial ?? null);
	let failed = $state(false);

	const url = $derived(`/api/paths/${pathId}/favorite`);

	async function request(method: 'GET' | 'PUT' | 'DELETE') {
		const res = await fetch(url, { method }).catch(() => null);
		failed = !res?.ok;
		if (res?.ok) favorite = ((await res.json()) as { favorite: boolean }).favorite;
	}

	function toggle() {
		if (favorite && !confirm('Are you sure you want to unfavorite this?')) return;
		void request(favorite ? 'DELETE' : 'PUT');
	}

	onMount(() => {
		if (initial === undefined) void request('GET');
	});
</script>

<button
	type="button"
	aria-pressed={favorite === true}
	aria-label="Favorite this path"
	title={favorite ? 'Remove from favorites' : 'Add to favorites'}
	disabled={favorite === null}
	onclick={toggle}
>
	{favorite ? '\u2605' : '\u2606'}
</button>
{#if failed}<small role="alert">Could not save, try again</small>{/if}
