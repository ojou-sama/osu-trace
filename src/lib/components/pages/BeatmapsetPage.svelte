<script lang="ts">
	import { difficultyKey, type BeatmapsetView } from '#lib/shared/pages.ts';
	import PageLink from './PageLink.svelte';

	let { view }: { view: BeatmapsetView } = $props();

	const date = (value: string | null) => (value ? value.slice(0, 10) : '-');
</script>

<img class="cover" src={view.cover} alt="" />
<a class="osu" href={`https://osu.ppy.sh/beatmapsets/${view.id}`} target="_blank" rel="noreferrer">
	view on osu!
</a>

<h2>
	<span><PageLink key={view.artist.key} label={view.artist.label} pickable /></span>
	<span><PageLink key={view.title.key} label={view.title.label} pickable /></span>
</h2>

<p class="row">
	<img class="avatar" src={view.mapper.avatarUrl} alt="" width="32" height="32" />
	mapped by <PageLink key={view.mapper.key} label={view.mapper.name} pickable />
</p>

<dl>
	<dt>Status</dt>
	<dd>{view.status}</dd>
	<dt>Submitted</dt>
	<dd>{date(view.submittedDate)}</dd>
	<dt>Ranked</dt>
	<dd>{date(view.rankedDate)}</dd>
	{#if view.source}
		<dt>Source</dt>
		<dd><PageLink key={view.source.key} label={view.source.label} pickable /></dd>
	{/if}
</dl>

{#if view.tags.length}
	<p class="row">
		Tags:
		{#each view.tags as tag (tag.key)}
			<PageLink key={tag.key} label={tag.label} pickable />
		{/each}
	</p>
{/if}

<h3>Difficulties</h3>
<ul class="plain">
	{#each view.difficulties as diff (diff.id)}
		{@const search = difficultyKey(diff.version)}
		<li class="row">
			<span>
				{#if search}
					<PageLink key={search} label={diff.version} pickable />
				{:else}
					{diff.version}
				{/if}
				({diff.stars.toFixed(2)}*)
			</span>
			{#each diff.mappers as mapper (mapper.id)}
				<img class="avatar" src={mapper.avatarUrl} alt="" width="20" height="20" />
				<PageLink key={mapper.key} label={mapper.name} />
			{/each}
		</li>
	{/each}
</ul>

<style>
	.cover {
		display: block;
		width: 100%;
		max-height: 160px;
		object-fit: cover;
	}
	.osu {
		font-size: 0.75rem;
	}
	h2 span {
		display: block;
	}
	dl {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.25rem 1rem;
	}
	dd {
		margin: 0;
	}
</style>
