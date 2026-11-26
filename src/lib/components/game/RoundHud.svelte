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
	$effect(() => {
		if (done) return;
		const timer = setInterval(() => (now = Date.now()), 250);
		return () => clearInterval(timer);
	});
</script>

<header class="hud">
	<div>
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
		<div>Ranked by {room.settings.scoring === 'time' ? 'fastest time' : 'fewest clicks'}</div>
	</div>
</header>

<style>
	.hud {
		display: flex;
		justify-content: space-between;
		border: 1px solid #ccc;
		padding: 0.5rem 0.75rem;
		margin-bottom: 0.75rem;
	}
</style>
