<script lang="ts">
	import { page } from '$app/state';

	let { currentUser } = $props<{ currentUser: App.OsuAuthUser | null }>();

	const loginHref = $derived.by(() => {
		const next = `${page.url.pathname}${page.url.search}`;
		return `/auth/osu/login?next=${encodeURIComponent(next)}`;
	});
</script>

<div class="auth-nav">
	{#if currentUser}
		<a class="auth-profile" href={`/profile/${currentUser.id}`}>
			<img class="auth-avatar" src={currentUser.avatarUrl} alt={`${currentUser.username} avatar`} />
			<span>{currentUser.username}</span>
		</a>

		<form method="POST" action="/auth/osu/logout">
			<button class="auth-logout" type="submit">Log out</button>
		</form>
	{:else}
		<a class="auth-login" href={loginHref}>Log in with osu!</a>
	{/if}
</div>

<style>
	.auth-nav {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.auth-login,
	.auth-profile {
		color: #111;
		text-decoration: none;
		font-weight: 600;
	}

	.auth-profile {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}

	.auth-avatar {
		width: 1.8rem;
		height: 1.8rem;
		border-radius: 50%;
		object-fit: cover;
		border: 1px solid #ddd;
	}

	.auth-logout {
		font: inherit;
		font-size: 0.875rem;
		padding: 0.3rem 0.6rem;
		border: 1px solid #ccc;
		border-radius: 0.4rem;
		background: #fff;
		cursor: pointer;
	}
</style>
