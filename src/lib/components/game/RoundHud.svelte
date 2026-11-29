<script lang="ts">
	import type { GameConnection } from '#lib/game/connection.svelte.ts';
	import { formatTime } from '#lib/game/format.ts';
	import type { PlayerState, RoomState } from '#lib/shared/protocol.ts';

	let {
		conn,
		room,
		me,
		done
	}: { conn: GameConnection; room: RoomState; me: PlayerState | null; done: boolean } = $props();

	let now = $state(Date.now());
	/** From this player's start until the round is cut off. Null in the daily. */
	const total = $derived(
		conn.roundEndsAt === null
			? null
			: Math.round((conn.roundEndsAt - conn.roundStartedAt) / 1000) * 1000
	);
	// With a limit the clock runs for the whole round. In the daily it stops on finishing.
	const clock = $derived(
		total === null
			? formatTime(me?.timeMs ?? now - conn.roundStartedAt)
			: `${formatTime(Math.min(total, now - conn.roundStartedAt))} / ${formatTime(total)}`
	);

	$effect(() => {
		// A finished player still watches the round clock.
		if (done && conn.roundEndsAt === null) return;
		now = Date.now();
		const timer = setInterval(() => (now = Date.now()), 250);
		return () => clearInterval(timer);
	});
</script>

<header class="hud">
	<div>
		{#if room.roundCount > 1}
			<div>Round {room.round} of {room.roundCount}</div>
		{/if}
		<div>Start: {room.start?.artist} - {room.start?.title} ({room.start?.mapper})</div>
		<div>Goal: <strong>{room.end?.artist} - {room.end?.title}</strong> ({room.end?.mapper})</div>
		{#if room.end}
			<img src={room.end.cover} alt="" width="120" height="40" />
		{/if}
	</div>
	<div>
		<div>
			Moves: <strong>{conn.moves}</strong> &middot; Time:
			<strong role="timer">{clock}</strong>
		</div>
		{#if total !== null && me && me.timeMs !== null}
			<div>You finished in {formatTime(me.timeMs)}</div>
		{/if}
		{#if room.kind === 'lobby'}
			<div>Ranked by {room.settings.scoring === 'time' ? 'fastest time' : 'fewest clicks'}</div>
		{/if}
	</div>
</header>

<style>
	.hud {
		display: flex;
		justify-content: space-between;
		border: 1px solid var(--border);
		padding: 0.5rem 0.75rem;
		margin-bottom: 0.5rem;
	}
</style>
