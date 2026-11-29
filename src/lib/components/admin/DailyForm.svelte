<script lang="ts">
	import { untrack } from 'svelte';
	import MapSlot from '#lib/components/game/MapSlot.svelte';
	import type { AdminDaily } from '#lib/shared/daily.ts';

	/** One upcoming daily. `daily` is null until it is first saved. */
	let {
		daily,
		initialDate,
		today,
		onsaved,
		onremove
	}: {
		daily: AdminDaily | null;
		initialDate: string;
		today: string;
		onsaved: (date: string) => void;
		onremove: () => void;
	} = $props();

	type Slot = { id: number | null; name: string | undefined };

	const initial = untrack(() => daily);
	const locked = initial?.locked ?? false;
	let id = $state(initial?.id ?? null);
	let date = $state(untrack(() => initialDate));
	let start = $state<Slot>({
		id: initial?.startId ?? null,
		name: initial?.startName ?? undefined
	});
	let end = $state<Slot>({ id: initial?.endId ?? null, name: initial?.endName ?? undefined });

	const current = () => `${date} ${start.id} ${end.id}`;
	/** The values as last saved. Null for a new daily. */
	let stored = $state(initial ? untrack(current) : null);
	const changed = $derived(stored !== current());

	let saving = $state(false);
	let problem = $state('');

	const weekday = $derived(
		date ? new Date(date).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) : ''
	);

	async function pick(slot: Slot, setId: number | null) {
		slot.id = setId;
		slot.name = setId === null ? undefined : 'Looking up...';
		problem = '';
		if (setId === null) return;

		const res = await fetch(`/api/admin/sets/${setId}`).catch(() => null);
		const name = res?.ok ? ((await res.json()) as { name: string }).name : null;
		// A newer id may have been typed in the meantime.
		if (slot.id !== setId) return;
		slot.name = name ?? (res?.status === 404 ? 'No such beatmapset' : 'Could not look up');
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (!date || start.id === null || end.id === null) {
			problem = 'Fill in a date, a start and an end';
			return;
		}

		saving = true;
		problem = '';
		const sent = current();
		const sentDate = date;
		const res = await fetch('/api/admin/dailies', {
			method: 'PUT',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ id, date, startId: start.id, endId: end.id })
		}).catch(() => null);
		const body = (await res?.json().catch(() => null)) as { id?: number; message?: string } | null;
		saving = false;

		if (!res?.ok || !body?.id) {
			problem = body?.message ?? 'Could not save, try again';
			return;
		}
		id = body.id;
		stored = sent;
		onsaved(sentDate);
	}
</script>

<form class="daily" onsubmit={save} novalidate>
	<fieldset disabled={locked}>
		<div class="fields">
			<label class="date">
				Date
				<input type="date" min={today} bind:value={date} oninput={() => (problem = '')} />
				<small>{weekday}{date === today ? ' (today)' : ''}</small>
			</label>
			<MapSlot
				label="Start"
				empty="Not set"
				id={start.id}
				name={start.name}
				onpick={(setId) => pick(start, setId)}
			/>
			<MapSlot
				label="End"
				empty="Not set"
				id={end.id}
				name={end.name}
				onpick={(setId) => pick(end, setId)}
			/>
		</div>

		<div class="row">
			{#if !locked}
				<button type="submit" disabled={saving || !changed}>
					{saving ? 'Saving...' : id === null ? 'Save' : 'Update'}
				</button>
				{#if id === null}
					<button type="button" onclick={onremove}>Discard</button>
				{/if}
			{/if}
			{#if problem}
				<span role="alert">{problem}</span>
			{:else if locked}
				<small>Already played, so it cannot change.</small>
			{:else if !changed}
				<small role="status">Saved</small>
			{:else if id !== null}
				<small>Unsaved changes</small>
			{/if}
		</div>
	</fieldset>
</form>

<style>
	.daily {
		margin-bottom: 0.75rem;
	}
	fieldset {
		border: 1px solid var(--border);
		margin: 0;
		padding: 0.75rem;
		min-width: 0;
	}
	.fields {
		display: grid;
		grid-template-columns: 10rem 1fr 1fr;
		gap: 0.75rem;
		margin-bottom: 0.5rem;
	}
	.date {
		display: grid;
		gap: 0.25rem;
		align-content: start;
	}
	@media (max-width: 740px) {
		.fields {
			grid-template-columns: 1fr;
		}
	}
</style>
