<script lang="ts">
	import type { GameConnection } from '#lib/game/connection.svelte.ts';
	import { MAX_CHAT_LENGTH, type RoomState } from '#lib/shared/protocol.ts';

	let { conn, room }: { conn: GameConnection; room: RoomState } = $props();

	let text = $state('');
	let list: HTMLUListElement;

	// Follows the newest message. Other room updates leave the scroll position alone.
	const newest = $derived(room.chat.at(-1)?.id);
	$effect(() => {
		if (newest !== undefined) list.scrollTop = list.scrollHeight;
	});

	function send(event: SubmitEvent) {
		event.preventDefault();
		if (!text.trim()) return;
		conn.send({ t: 'chat', text });
		text = '';
	}
</script>

<h3>Chat</h3>
<ul class="plain chat" bind:this={list}>
	{#each room.chat as message (message.id)}
		<li><strong>{message.username}:</strong> {message.text}</li>
	{/each}
</ul>
<form onsubmit={send}>
	<input type="text" bind:value={text} maxlength={MAX_CHAT_LENGTH} placeholder="Message" />
	<button type="submit">Send</button>
</form>

<style>
	.chat {
		max-height: 16rem;
		overflow-y: auto;
		overflow-wrap: anywhere;
		margin-bottom: 0.5rem;
	}
</style>
