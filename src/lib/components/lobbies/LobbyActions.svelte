<script lang="ts">
	import { goto } from '$app/navigation';
	import Panel from '../layout/Panel.svelte';

	let joinId = $state('');

	function createLobby() {
		const id = crypto.randomUUID().replace(/-/g, '').slice(0, 6);
		void goto(`/games/${id}`);
	}

	function joinLobby(event: SubmitEvent) {
		event.preventDefault();
		const id = joinId
			.trim()
			.toLowerCase()
			.replace(/^lobby-/, '');
		if (id) void goto(`/games/${id}`);
	}
</script>

<Panel title="Play">
	<div class="row actions">
		<button type="button" onclick={createLobby}>Create lobby</button>
		<form class="row" onsubmit={joinLobby}>
			<input type="text" bind:value={joinId} placeholder="lobby ID" aria-label="Lobby ID" />
			<button type="submit">Join</button>
		</form>
	</div>
</Panel>

<style>
	.actions {
		justify-content: space-between;
	}
</style>
