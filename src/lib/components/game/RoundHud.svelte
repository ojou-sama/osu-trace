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
	const secondsLeft = $derived(
		conn.roundEndsAt === null ? null : Math.max(0, Math.ceil((conn.roundEndsAt - now) / 1000))
	);

	const countdown = $derived(
		secondsLeft === null
			? ''
			: `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`
	);

	$effect(() => {
		// A finished player still watches the countdown.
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
			<strong>{formatTime(me?.timeMs ?? now - conn.roundStartedAt)}</strong>
		</div>
		{#if secondsLeft !== null}
			<div role="timer">Round ends in <strong>{countdown}</strong></div>
		{/if}
		<div>Ranked by {room.settings.scoring === 'time' ? 'fastest time' : 'fewest clicks'}</div>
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
