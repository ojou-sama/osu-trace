<script lang="ts">
	import type { GameConnection } from '#lib/game/connection.svelte.ts';
	import {
		RULESETS,
		type LobbySettings,
		type PlayerState,
		type RoomKind,
		type RoomState,
		type Ruleset
	} from '#lib/shared/protocol.ts';

	let {
		conn,
		room,
		me,
		isHost,
		kind
	}: {
		conn: GameConnection;
		room: RoomState;
		me: PlayerState | null;
		isHost: boolean;
		kind: RoomKind;
	} = $props();

	const readyCount = $derived(
		`${room.players.filter((player) => player.ready).length}/${room.players.length}`
	);

	let starting = $state(false);
	$effect(() => {
		if (conn.error) starting = false;
	});

	function start() {
		starting = true;
		conn.send({ t: 'start' });
	}

	/** At least one mode must stay selected. */
	function toggleRuleset(id: Ruleset, box: HTMLInputElement) {
		const current = room.settings.rulesets;
		const next = box.checked ? [...current, id] : current.filter((r) => r !== id);
		if (next.length === 0) {
			box.checked = true;
			return;
		}
		conn.send({ t: 'configure', settings: { rulesets: next } });
	}
</script>

{#if kind === 'daily'}
	<p>Starting today's daily...</p>
{:else}
	<fieldset disabled={!isHost}>
		<legend>Settings</legend>

		<label>
			Start / end maps
			<select
				value={room.settings.mode}
				onchange={(e) =>
					conn.send({
						t: 'configure',
						settings: { mode: e.currentTarget.value as LobbySettings['mode'] }
					})}
			>
				<option value="random">Random</option>
				<option value="fixed">Choose</option>
			</select>
		</label>

		{#if room.settings.mode === 'fixed'}
			<label>
				Start beatmapset ID
				<input
					type="number"
					min="1"
					value={room.settings.startId ?? ''}
					onchange={(e) =>
						conn.send({
							t: 'configure',
							settings: { startId: Number(e.currentTarget.value) || null }
						})}
				/>
				{#if room.startName}<span>{room.startName}</span>{/if}
			</label>
			<label>
				End beatmapset ID
				<input
					type="number"
					min="1"
					value={room.settings.endId ?? ''}
					onchange={(e) =>
						conn.send({
							t: 'configure',
							settings: { endId: Number(e.currentTarget.value) || null }
						})}
				/>
				{#if room.endName}<span>{room.endName}</span>{/if}
			</label>
		{:else}
			<div>
				Random maps from
				{#each RULESETS as ruleset (ruleset.id)}
					<label class="check">
						<input
							type="checkbox"
							checked={room.settings.rulesets.includes(ruleset.id)}
							onchange={(e) => toggleRuleset(ruleset.id, e.currentTarget)}
						/>
						{ruleset.label}
					</label>
				{/each}
			</div>
		{/if}

		<label>
			Ranking
			<select
				value={room.settings.scoring}
				onchange={(e) =>
					conn.send({
						t: 'configure',
						settings: { scoring: e.currentTarget.value as LobbySettings['scoring'] }
					})}
			>
				<option value="clicks">Fewest clicks</option>
				<option value="time">Fastest time</option>
			</select>
		</label>

		<label>
			Visibility
			<select
				value={room.settings.visibility}
				onchange={(e) =>
					conn.send({
						t: 'configure',
						settings: { visibility: e.currentTarget.value as LobbySettings['visibility'] }
					})}
			>
				<option value="private">Private (join by ID)</option>
				<option value="public">Public (listed)</option>
			</select>
		</label>
	</fieldset>

	<p class="row">
		<button type="button" onclick={() => conn.send({ t: 'ready', ready: !me?.ready })}>
			{me?.ready ? 'Unready' : 'Ready'}
		</button>
		{#if isHost}
			<button type="button" onclick={start} disabled={starting}>
				{starting ? 'Starting...' : `Start (${readyCount})`}
			</button>
		{:else}
			<span>{readyCount} ready. Waiting for the host to start...</span>
		{/if}
	</p>
{/if}

<style>
	fieldset {
		display: grid;
		gap: 0.5rem;
		margin-bottom: 0.75rem;
	}
	label {
		display: grid;
		gap: 0.25rem;
	}
	.check {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		margin-right: 0.75rem;
	}
</style>
