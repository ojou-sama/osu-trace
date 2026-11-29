<script lang="ts">
	import { formatTime } from '#lib/game/format.ts';
	import type { RecentLobby } from '#lib/server/game/paths.ts';
	import FavoriteStar from './FavoriteStar.svelte';
	import PathSteps from './PathSteps.svelte';

	/** Lobbies, their matches and the player's path in each round. All start collapsed. */
	let { lobbies, isOwn }: { lobbies: RecentLobby[]; isOwn: boolean } = $props();
</script>

{#each lobbies as lobby (lobby.id)}
	<details class="lobby">
		<summary>
			Lobby {lobby.code} &middot; {lobby.date} &middot; {lobby.roundsPlayed}
			{lobby.roundsPlayed === 1 ? 'round' : 'rounds'}
		</summary>
		{#each lobby.matches as match, i (match.id)}
			<h4>Match {i + 1}</h4>
			{#each match.rounds as path (path.id)}
				<details class="round">
					<summary>
						Round {path.round}: {path.start.label} &rarr; {path.end.label} &middot;
						{path.finished ? `${path.moves} moves, ${formatTime(path.durationMs)}` : 'did not finish'}
					</summary>
					<div class="path">
						<PathSteps steps={path.steps} />
						{#if isOwn}<FavoriteStar pathId={path.id} initial={path.favorited} />{/if}
					</div>
				</details>
			{/each}
		{/each}
	</details>
{:else}
	<p>No recent lobbies.</p>
{/each}

<style>
	.lobby {
		border: 1px solid var(--border);
		padding: 0.5rem 0.75rem;
		margin-bottom: 0.5rem;
	}
	summary {
		cursor: pointer;
	}
	h4 {
		margin: 0.75rem 0 0.25rem;
	}
	.round {
		margin-left: 0.75rem;
	}
	.path {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
	}
</style>
