<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import AuthNav from '#lib/components/layout/AuthNav.svelte';

	let { children, data } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>osu! map race</title>
</svelte:head>

<div class="app-shell">
	<header class="site-header">
		<nav class="site-nav" aria-label="Main">
			<a href="/">Home</a>
			<a href="/daily">Daily</a>
			{#if data.isAdmin}
				<a href="/admin">Admin</a>
			{/if}
		</nav>

		<AuthNav currentUser={data.currentUser} />
	</header>

	<main class="site-main">
		{@render children()}
	</main>

	<footer class="site-footer">
		<p>osu! map race</p>
	</footer>
</div>
