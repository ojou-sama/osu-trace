<script lang="ts">
	import type { UserView } from '#lib/shared/pages.ts';
	import SetCard from './SetCard.svelte';

	let { view }: { view: UserView } = $props();
</script>

<p class="row">
	<img class="avatar" src={view.avatarUrl} alt="" width="64" height="64" />
	<strong>{view.username}</strong>
</p>

{#if view.sections.length === 0}
	<p>This user has no beatmapsets. Use back.</p>
{/if}
{#each view.sections as section (section.title)}
	<h3>{section.title} ({section.beatmapsets.length})</h3>
	<ul class="plain">
		{#each section.beatmapsets as set (set.key)}
			<SetCard {set} page={view.key} />
		{/each}
	</ul>
{/each}
