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
		onmore,
		onexact
	}: {
		view: PageView;
		disabled?: boolean;
		loadingMore?: boolean;
		onmove: (key: PageKey) => void;
		onmore: () => void;
		onexact: (exact: boolean) => void;
	} = $props();

	setNav({
		get disabled() {
			return disabled;
		},
		move: (key) => onmove(key)
	});

	// A new page starts at the top. "Load more" keeps the key, so it stays put.
	const key = $derived(view.key);
	$effect(() => {
		if (key) window.scrollTo(0, 0);
	});

	/** Words picked for the search, and the page they came from. */
	let picked = $state<{ page: PageKey; words: string[] }>({ page: '', words: [] });
	const words = $derived(picked.page === view.key ? picked.words : []);
	const setWords = (next: string[]) => (picked = { page: view.key, words: next });

	const placeholder = $derived(
		view.type === 'beatmapset'
			? 'Right-click a word to add it to the search'
			: view.type === 'search'
				? searchLabel(view)
				: ''
	);

	function pickWord(event: MouseEvent) {
		const target = (event.target as Element).closest<HTMLElement>('[data-word]');
		const word = target?.dataset.word;
		if (!word || disabled) return;

		event.preventDefault();
		if (words.includes(word)) removeWord(word);
		else setWords([...words, word]);
	}

	const removeWord = (word: string) => setWords(words.filter((other) => other !== word));
</script>

<article class="viewer" oncontextmenu={pickWord}>
	{#if view.type !== 'user'}
		<SearchBar
			{words}
			{placeholder}
			{disabled}
			onremove={removeWord}
			onsearch={() => onmove(searchKey('words', words.join(' ')))}
		/>
	{/if}

	{#if view.type === 'beatmapset'}
		<BeatmapsetPage {view} />
	{:else if view.type === 'user'}
		<UserPage {view} />
	{:else}
		<SearchPage {view} {loadingMore} {onmore} {onexact} />
	{/if}
</article>

<style>
	.viewer {
		border: 1px solid var(--border);
		padding: 1rem;
	}
</style>
