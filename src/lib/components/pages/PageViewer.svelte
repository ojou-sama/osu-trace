<script lang="ts">
	import { searchKey, searchLabel, type PageKey, type PageView } from '#lib/shared/pages.ts';
	import BeatmapsetPage from './BeatmapsetPage.svelte';
	import { setNav } from './nav.ts';
	import SearchBar from './SearchBar.svelte';
	import SearchPage from './SearchPage.svelte';
	import UserPage from './UserPage.svelte';

	let {
		view,
		disabled = false,
		loadingMore = false,
		onmove,
		onmore
	}: {
		view: PageView;
		disabled?: boolean;
		loadingMore?: boolean;
		onmove: (key: PageKey) => void;
		onmore: () => void;
	} = $props();

	setNav({
		get disabled() {
			return disabled;
		},
		move: (key) => onmove(key)
	});

	/** Words picked for the search, and the page they came from. */
	let picked = $state<{ page: PageKey; words: string[] }>({ page: '', words: [] });
	const words = $derived(picked.page === view.key ? picked.words : []);
	const setWords = (next: string[]) => (picked = { page: view.key, words: next });

	const placeholder = $derived(
		view.type === 'beatmapset'
			? 'Right-click a word to add it to the search'
			: view.type === 'search'
				? searchLabel(view.field, view.query)
				: 'Search'
	);

	function pickWord(event: MouseEvent) {
		const target = (event.target as Element).closest<HTMLElement>('[data-word]');
		const word = target?.dataset.word;
		if (!word || disabled) return;

		event.preventDefault();
		if (!words.includes(word)) setWords([...words, word]);
	}
</script>

<article class="viewer" oncontextmenu={pickWord}>
	<SearchBar
		{words}
		{placeholder}
		{disabled}
		onremove={(word) => setWords(words.filter((other) => other !== word))}
		onsearch={() => onmove(searchKey('words', words.join(' ')))}
	/>

	{#if view.type === 'beatmapset'}
		<BeatmapsetPage {view} />
	{:else if view.type === 'user'}
		<UserPage {view} />
	{:else}
		<SearchPage {view} {loadingMore} {onmore} />
	{/if}
</article>

<style>
	.viewer {
		border: 1px solid #ccc;
		padding: 1rem;
	}
</style>
