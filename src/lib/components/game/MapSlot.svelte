<script lang="ts">
	import { cardCover } from '#lib/shared/pages.ts';

	/** One map of a round, picked by set ID. */
	let {
		label,
		id,
		name,
		onpick,
		empty = 'Random'
	}: {
		label: string;
		id: number | null;
		name: string | undefined;
		onpick: (id: number | null) => void;
		/** Shown while no set is picked. */
		empty?: string;
	} = $props();
</script>

<div class="slot">
	{#if id === null}
		<div class="cover">{empty}</div>
	{:else}
		<img class="cover" src={cardCover(id)} alt="" />
	{/if}
	<label>
		{label} set ID
		<input
			type="number"
			min="1"
			placeholder={empty.toLowerCase()}
			value={id ?? ''}
			onchange={(e) => onpick(Number(e.currentTarget.value) || null)}
		/>
	</label>
	{#if id !== null}<small>{name ?? '?'}</small>{/if}
</div>

<style>
	.slot {
		display: grid;
		gap: 0.25rem;
		align-content: start;
		min-width: 0;
	}
	.cover {
		display: grid;
		place-items: center;
		width: 100%;
		height: 56px;
		object-fit: cover;
		border: 1px solid var(--border);
		color: var(--muted);
	}
	input {
		width: 100%;
		/* No up and down arrows. */
		appearance: textfield;
	}
	input::-webkit-inner-spin-button,
	input::-webkit-outer-spin-button {
		appearance: none;
		margin: 0;
	}
</style>
