<script lang="ts">
	let {
		words,
		placeholder,
		disabled,
		onremove,
		onsearch
	}: {
		words: string[];
		placeholder: string;
		disabled: boolean;
		onremove: (word: string) => void;
		onsearch: () => void;
	} = $props();

	function submit(event: SubmitEvent) {
		event.preventDefault();
		onsearch();
	}
</script>

<form class="row" onsubmit={submit}>
	<div class="row box" class:empty={words.length === 0}>
		{#each words as word (word)}
			<button type="button" onclick={() => onremove(word)} aria-label={`Remove ${word}`}>
				{word} &times;
			</button>
		{:else}
			{placeholder}
		{/each}
	</div>
	<button type="submit" disabled={disabled || words.length === 0}>Search</button>
</form>

<style>
	form {
		margin-bottom: 1rem;
	}
	.box {
		flex: 1;
		min-height: 2.25rem;
		border: 1px solid var(--border);
		padding: 0.25rem 0.5rem;
	}
	.empty {
		color: var(--muted);
	}
</style>
