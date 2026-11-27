<script lang="ts">
	import { parseKey, type PageKey } from '#lib/shared/pages.ts';
	import type { PathStep } from '#lib/shared/protocol.ts';

	/** Every page of a path, in order. */
	let { steps }: { steps: PathStep[] } = $props();

	function osuUrl(key: PageKey): string | null {
		const page = parseKey(key);
		if (page?.type === 'beatmapset') return `https://osu.ppy.sh/beatmapsets/${page.id}`;
		if (page?.type === 'user') return `https://osu.ppy.sh/users/${page.id}`;
		return null;
	}
</script>

<ol>
	{#each steps as { key, label, mapper }, i (`${i}-${key}`)}
		{@const href = osuUrl(key)}
		<li>
			{#if href}
				<a {href} target="_blank" rel="noreferrer">{label}</a>
			{:else}
				{label}
			{/if}
			{#if mapper}({mapper}){/if}
		</li>
	{/each}
</ol>
