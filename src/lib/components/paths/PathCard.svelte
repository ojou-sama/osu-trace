<script lang="ts">
	import { formatTime } from '#lib/game/format.ts';
	import type { ListedPath } from '#lib/server/game/paths.ts';
	import Panel from '../layout/Panel.svelte';
	import PathView from './PathView.svelte';

	let { path, isOwn }: { path: ListedPath; isOwn: boolean } = $props();
</script>

<Panel>
	<div>
		{path.start.label} ({path.start.mapper ?? '?'}) &rarr;
		<strong>{path.end.label}</strong> ({path.end.mapper ?? '?'})
	</div>
	<div>
		{path.finished ? `${path.moves} moves, ${formatTime(path.durationMs)}` : 'did not finish'}
		&middot; {path.mode} &middot; {path.date}
	</div>
	<PathView steps={path.steps} favoriteId={isOwn ? path.id : null} favorited={path.favorited} />
</Panel>
