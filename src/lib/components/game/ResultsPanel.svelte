<script lang="ts">
	import type { GameConnection } from '#lib/game/connection.svelte.ts';
	import { formatTime } from '#lib/game/format.ts';
	import { parseKey, type PageKey } from '#lib/shared/pages.ts';
	import type { PlayerState, RoomKind, RoomState } from '#lib/shared/protocol.ts';

	let {
		conn,
		room,
		me,
		isHost,
		kind,
		puzzleDate
	}: {
		conn: GameConnection;
		room: RoomState;
		me: PlayerState | null;
		isHost: boolean;
		kind: RoomKind;
		puzzleDate: string | null;
	} = $props();

	function osuUrl(key: PageKey): string | null {
		const page = parseKey(key);
		if (page?.type === 'beatmapset') return `https://osu.ppy.sh/beatmapsets/${page.id}`;
		if (page?.type === 'user') return `https://osu.ppy.sh/users/${page.id}`;
		return null;
	}

	const shareText = $derived(
		`osu-trace daily ${puzzleDate}: ${me?.status === 'finished' ? `${me.moves} moves` : 'gave up'}`
	);

	const hasNextRound = $derived(room.round < room.roundCount);
	const here = $derived(room.players.filter((player) => player.connected));
	const ready = $derived(here.filter((player) => player.ready).length);
	const readyCount = $derived(`${ready}/${here.length}`);
	const nextLabel = $derived(ready < here.length ? 'Force start' : 'Next round');

	let starting = $state(false);
	$effect(() => {
		if (conn.error) starting = false;
	});

	function startNextRound() {
		starting = true;
		conn.send({ t: 'start' });
	}

	let copied = $state(false);
	async function copyShare() {
		try {
			await navigator.clipboard.writeText(shareText);
			copied = true;
		} catch {
			copied = false;
		}
	}
</script>

<h2>
	Results
	{#if room.roundCount > 1}(round {room.round} of {room.roundCount}){/if}
</h2>
<p>Ranked by {room.settings.scoring === 'time' ? 'fastest time' : 'fewest clicks'}</p>
<p>
	{room.start?.artist} - {room.start?.title} ({room.start?.mapper}) &rarr;
	{room.end?.artist} - {room.end?.title} ({room.end?.mapper})
</p>

<ol>
	{#each room.players as player (player.id)}
		<li>
			<strong>{player.username}</strong>:
			{player.status === 'finished'
				? `${player.moves} moves, ${formatTime(player.timeMs)}`
				: 'did not finish'}
			{#if player.path}
				<details>
					<summary>Path ({player.path.length - 1} moves)</summary>
					<ol>
						{#each player.path as { key, label, mapper }, i (`${i}-${key}`)}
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
				</details>
			{/if}
		</li>
	{/each}
</ol>

{#if kind === 'daily'}
	<p>
		<code>{shareText}</code>
		<button type="button" onclick={copyShare}>{copied ? 'Copied' : 'Copy'}</button>
	</p>
{:else if hasNextRound}
	<p>The next round starts when everyone is ready.</p>
	<p class="row">
		<button type="button" onclick={() => conn.send({ t: 'ready', ready: !me?.ready })}>
			{me?.ready ? 'Unready' : 'Ready'}
		</button>
		{#if isHost}
			<button type="button" onclick={startNextRound} disabled={starting}>
				{starting ? 'Starting...' : `${nextLabel} (${readyCount})`}
			</button>
			<button type="button" onclick={() => conn.send({ t: 'lobby' })}>End game</button>
		{:else}
			<span>{readyCount} ready</span>
		{/if}
	</p>
{:else if isHost}
	<button type="button" onclick={() => conn.send({ t: 'lobby' })}>Back to lobby</button>
{:else}
	<p>Waiting for the host to return to the lobby...</p>
{/if}
