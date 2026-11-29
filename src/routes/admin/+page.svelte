<script lang="ts">
	import { untrack } from 'svelte';
	import DailyForm from '#lib/components/admin/DailyForm.svelte';
	import Panel from '#lib/components/layout/Panel.svelte';
	import { nextDay, type AdminDaily } from '#lib/shared/daily.ts';

	let { data } = $props();

	type Row = { key: number; date: string; daily: AdminDaily | null };

	// The list is edited here after loading, so it does not follow `data`. Rows keep their
	// place until the next visit, so nothing jumps while editing.
	let rows = $state<Row[]>(
		untrack(() => data.dailies.map((daily, key) => ({ key, date: daily.date, daily })))
	);
	let nextKey = untrack(() => data.dailies.length);

	/** Appends an empty daily on the first date without one. */
	function add() {
		const taken = new Set([
			...rows.map((row) => row.date),
			...(data.todayTaken ? [data.today] : [])
		]);
		let date = data.today;
		while (taken.has(date)) date = nextDay(date);
		rows.push({ key: nextKey++, date, daily: null });
	}
</script>

<h1>Admin</h1>

<Panel title="Dailies">
	<p><small>Dates are in UTC. Today is {data.today}.</small></p>

	{#each rows as row (row.key)}
		<DailyForm
			daily={row.daily}
			initialDate={row.date}
			today={data.today}
			onsaved={(date) => (row.date = date)}
			onremove={() => (rows = rows.filter((other) => other.key !== row.key))}
		/>
	{:else}
		<p>No upcoming dailies.</p>
	{/each}

	<button type="button" onclick={add}>Add daily</button>
</Panel>
