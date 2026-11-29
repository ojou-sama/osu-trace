<script lang="ts">
	import DailyScreen from '#lib/components/daily/DailyScreen.svelte';
	import PastDailies from '#lib/components/daily/PastDailies.svelte';

	let { data } = $props();
</script>

<h1>Daily</h1>

{#key data.daily.date}
	<DailyScreen daily={data.daily} />
{/key}
<PastDailies dailies={data.past} current={data.daily.date} />
