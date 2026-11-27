<script lang="ts">
	import DailyCard from '#lib/components/daily/DailyCard.svelte';
	import Columns from '#lib/components/layout/Columns.svelte';
	import LobbyActions from '#lib/components/lobbies/LobbyActions.svelte';
	import LobbyList from '#lib/components/lobbies/LobbyList.svelte';

	let { data } = $props();
</script>

<Columns>
	{#snippet main()}
		<LobbyActions />
		<LobbyList lobbies={data.lobbies} />
	{/snippet}
	{#snippet side()}
		<DailyCard daily={data.daily} resetsInMs={data.resetsInMs} />
	{/snippet}
</Columns>
