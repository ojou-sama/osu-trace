<script lang="ts">
	import { goto } from '$app/navigation';
	import { formatTime } from '#lib/game/format.ts';
	import type { DailyPage } from '#lib/server/game/daily-page.ts';
	import { discordText, shareText } from '#lib/shared/share.ts';
	import GameRoom from '../game/GameRoom.svelte';
	import Panel from '../layout/Panel.svelte';
	import FavoriteStar from '../paths/FavoriteStar.svelte';
	import PathSteps from '../paths/PathSteps.svelte';
	import DailyMaps from './DailyMaps.svelte';

	/** One day's puzzle: before playing, while playing, and once completed. */
	let { daily }: { daily: DailyPage } = $props();

	let playing = $state(false);
	let copied = $state<'plain' | 'discord' | null>(null);
	let copyFailed = $state(false);

	const puzzle = $derived(daily.puzzle);
	const result = $derived(puzzle?.result ?? null);

	const share = $derived(
		result && {
			date: daily.date,
			finished: result.finished,
			moves: result.moves,
			time: formatTime(result.durationMs),
			url: `${location.origin}/daily/${daily.date}`
		}
	);

	async function copy(kind: 'plain' | 'discord') {
		if (!share || !result) return;
		const text =
			kind === 'plain'
				? shareText(share)
				: discordText(
						share,
						result.steps.map((step) => step.label)
					);
		copied = null;
		copyFailed = false;
		try {
			await navigator.clipboard.writeText(text);
			copied = kind;
		} catch {
			copyFailed = true;
		}
	}

	/** The game has saved the result, so show the completed screen. */
	async function showResult() {
		// By date, in case a new day began while playing.
		await goto(`/daily/${daily.date}`, { replaceState: true, invalidateAll: true });
		playing = false;
	}
</script>

{#if !puzzle}
	<p>There is no daily puzzle {daily.isToday ? 'today' : 'for this day'}.</p>
{:else if result && share}
	<Panel title={`${result.finished ? 'Completed' : 'Gave up'} - ${daily.date}`}>
		<DailyMaps start={puzzle.start} end={puzzle.end} />

		<p>
			<strong>{result.moves}</strong>
			{result.moves === 1 ? 'move' : 'moves'}
			{#if result.finished}&middot; <strong>{share.time}</strong>{/if}
			{#if result.playedOn && result.playedOn > daily.date}&middot; played late{/if}
		</p>

		<div class="path">
			<strong>Your path</strong>
			{#if result.pathId !== null}
				<FavoriteStar pathId={result.pathId} initial={result.favorited} />
			{/if}
		</div>
		<PathSteps steps={result.steps} />

		<pre>{shareText(share)}</pre>
		<p class="row">
			<button type="button" onclick={() => copy('plain')}>
				{copied === 'plain' ? 'Copied' : 'Share'}
			</button>
			<button type="button" onclick={() => copy('discord')}>
				{copied === 'discord' ? 'Copied' : 'Share for Discord'}
			</button>
			{#if copyFailed}<span role="alert">Could not copy.</span>{/if}
		</p>
	</Panel>
{:else if playing}
	<GameRoom
		kind="daily"
		roomId={`daily-${daily.userId}-${daily.date}`}
		userId={daily.userId}
		gameUrl={daily.gameUrl}
		onrecorded={showResult}
	/>
{:else}
	<Panel title={`${daily.isToday ? "Today's daily" : 'Daily'} - ${daily.date}`}>
		<DailyMaps start={puzzle.start} end={puzzle.end} />
		<button type="button" onclick={() => (playing = true)}>
			{puzzle.started ? 'Continue' : 'Start'}
		</button>
		<p><small>You can leave and come back. The timer keeps running.</small></p>
	</Panel>
{/if}

<style>
	.path {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	pre {
		border: 1px solid var(--border);
		padding: 0.5rem;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
</style>
