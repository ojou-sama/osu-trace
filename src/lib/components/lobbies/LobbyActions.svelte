<script lang="ts">
	import { goto } from '$app/navigation';
	import Panel from '../layout/Panel.svelte';

	let joinId = $state('');
	let creating = $state(false);
	let failed = $state(false);

	async function createLobby() {
		creating = true;
		failed = false;
		const res = await fetch('/api/lobbies', { method: 'POST' }).catch(() => null);
		if (res?.status === 401) return location.assign('/auth/osu/login?next=/');
		creating = false;
		failed = !res?.ok;
		if (res?.ok) await goto(`/games/${((await res.json()) as { code: string }).code}`);
	}

	function joinLobby(event: SubmitEvent) {
		event.preventDefault();
		const id = joinId.trim().toLowerCase();
		if (id) void goto(`/games/${id}`);
	}
</script>

<Panel title="Play">
	<div class="row actions">
		<button type="button" onclick={createLobby} disabled={creating}>Create lobby</button>
		<form class="row" onsubmit={joinLobby}>
			<input
				type="text"
				bind:value={joinId}
				placeholder="ABCD"
				maxlength="4"
				aria-label="Lobby code"
			/>
			<button type="submit">Join</button>
		</form>
	</div>
	{#if failed}<p role="alert">Could not create a lobby, try again.</p>{/if}
</Panel>

<style>
	input {
		width: 6rem;
		text-transform: uppercase;
	}
	.actions {
		justify-content: space-between;
	}
</style>
