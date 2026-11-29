<script lang="ts">
	import type { GameConnection } from '#lib/game/connection.svelte.ts';
	import {
		MAX_ROUNDS,
		MAX_TIME_LIMIT,
		MIN_TIME_LIMIT,
		RULESETS,
		type LobbySettings,
		type PlayerState,
		type RoomKind,
		type RoomState,
		type RoundPick,
		type Ruleset
	} from '#lib/shared/protocol.ts';
	import MapSlot from './MapSlot.svelte';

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

	const ready = $derived(room.players.filter((player) => player.ready).length);
	const readyCount = $derived(`${ready}/${room.players.length}`);
	const startLabel = $derived(ready < room.players.length ? 'Force start' : 'Start');

	let showAll = $state(false);
	const shownRounds = $derived(showAll ? room.settings.rounds : room.settings.rounds.slice(0, 1));

	let starting = $state(false);
	$effect(() => {
		if (conn.error) starting = false;
	});

	function start() {
		starting = true;
		conn.send({ t: 'start' });
	}

	const setRounds = (rounds: RoundPick[]) => conn.send({ t: 'configure', settings: { rounds } });

	function setRoundCount(box: HTMLInputElement) {
		const count = Math.min(MAX_ROUNDS, Math.max(1, Math.trunc(Number(box.value)) || 1));
		box.value = String(count);
		setRounds(
			Array.from(
				{ length: count },
				(_, i) => room.settings.rounds[i] ?? { startId: null, endId: null }
			)
		);
	}

	function setTimeLimit(box: HTMLInputElement) {
		const typed = Math.trunc(Number(box.value)) || room.settings.timeLimit;
		const timeLimit = Math.min(MAX_TIME_LIMIT, Math.max(MIN_TIME_LIMIT, typed));
		box.value = String(timeLimit);
		conn.send({ t: 'configure', settings: { timeLimit } });
	}

	const setPick = (index: number, pick: Partial<RoundPick>) =>
		setRounds(
			room.settings.rounds.map((round, i) => (i === index ? { ...round, ...pick } : round))
		);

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

{#snippet roundSettings(round: RoundPick, i: number)}
	<div class="round">
		<strong>Round {i + 1}</strong>
		<MapSlot
			label="Start"
			id={round.startId}
			name={round.startId === null ? undefined : room.mapNames[round.startId]}
			onpick={(startId) => setPick(i, { startId })}
		/>
		<MapSlot
			label="End"
			id={round.endId}
			name={round.endId === null ? undefined : room.mapNames[round.endId]}
			onpick={(endId) => setPick(i, { endId })}
		/>
	</div>
{/snippet}

{#if kind === 'daily'}
	<p>Starting today's daily...</p>
{:else}
	<fieldset>
		<legend>Settings</legend>

		<div class="rounds-head">
			<fieldset class="plain" disabled={!isHost}>
				<label>
					Rounds (up to {MAX_ROUNDS})
					<input
						type="number"
						min="1"
						max={MAX_ROUNDS}
						value={room.settings.rounds.length}
						onchange={(e) => setRoundCount(e.currentTarget)}
					/>
				</label>
			</fieldset>
			{#if room.settings.rounds.length > 1}
				<button type="button" aria-expanded={showAll} onclick={() => (showAll = !showAll)}>
					{showAll ? '▾ Show first round only' : '▸ Show all rounds'}
				</button>
			{/if}
		</div>

		<fieldset class="plain" disabled={!isHost}>
			{#each shownRounds as round, i (i)}
				{@render roundSettings(round, i)}
			{/each}
		</fieldset>

		<fieldset class="plain" disabled={!isHost}>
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

			<label>
				Time limit per round (seconds)
				<input
					type="number"
					min={MIN_TIME_LIMIT}
					max={MAX_TIME_LIMIT}
					value={room.settings.timeLimit}
					onchange={(e) => setTimeLimit(e.currentTarget)}
				/>
			</label>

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
	</fieldset>

	<p class="row">
		<button type="button" onclick={() => conn.send({ t: 'ready', ready: !me?.ready })}>
			{me?.ready ? 'Unready' : 'Ready'}
		</button>
		{#if isHost}
			<button type="button" onclick={start} disabled={starting}>
				{starting ? 'Starting...' : `${startLabel} (${readyCount})`}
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
	.plain {
		border: 0;
		margin: 0;
		padding: 0;
		min-width: 0;
	}
	.rounds-head {
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		gap: 0.75rem;
	}
	.rounds-head .plain {
		flex: 1;
	}
	label {
		display: grid;
		gap: 0.25rem;
	}
	.round {
		display: grid;
		grid-template-columns: 5rem 1fr 1fr;
		gap: 0.75rem;
	}
	.check {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		margin-right: 0.75rem;
	}
</style>
