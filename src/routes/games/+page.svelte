<script lang="ts">
	import { goto } from '$app/navigation';

	let { data } = $props();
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

<h1>Games</h1>

<p><button type="button" onclick={createLobby}>Create lobby</button></p>
<p>Lobbies are private by default. To play alone, create a lobby and start it yourself.</p>

<form onsubmit={joinLobby}>
	<label>
		Join by ID
		<input type="text" bind:value={joinId} placeholder="lobby ID" />
	</label>
	<button type="submit">Join</button>
</form>

<h2>Public lobbies</h2>
{#if data.unavailable}
	<p>Could not reach the game server.</p>
{:else if data.lobbies.length === 0}
	<p>No public lobbies right now.</p>
{:else}
	<ul>
		{#each data.lobbies as lobby (lobby.roomId)}
			<li>
				<a href={`/games/${lobby.roomId.replace('lobby-', '')}`}>{lobby.hostName}'s lobby</a>
				- {lobby.players} players, {lobby.phase === 'lobby' ? 'waiting' : lobby.phase}, {lobby.rounds}
				{lobby.rounds === 1 ? 'round' : 'rounds'}
			</li>
		{/each}
	</ul>
	<p><a href="/games">Refresh</a></p>
{/if}
