<script lang="ts">
	import { page } from '$app/state';
	import { LayoutGrid, Gauge, Layers, Headphones } from 'lucide-svelte';

	const items = [
		{ href: '/', label: 'Início', icon: LayoutGrid },
		{ href: '/velocidade', label: 'Velocidade', icon: Gauge },
		{ href: '/planos', label: 'Planos', icon: Layers },
		{ href: '/suporte', label: 'Suporte', icon: Headphones }
	];

	function isActive(href: string, pathname: string): boolean {
		if (href === '/') return pathname === '/';
		return pathname.startsWith(href);
	}
</script>

<nav class="bottom-nav" aria-label="Navegação principal">
	{#each items as item}
		{@const active = isActive(item.href, page.url.pathname)}
		{@const Icon = item.icon}
		<a href={item.href} class="nav-item" class:active aria-current={active ? 'page' : undefined}>
			<Icon size={21} strokeWidth={active ? 2.2 : 1.75} />
			<span>{item.label}</span>
		</a>
	{/each}
</nav>

<style>
	.bottom-nav {
		position: fixed;
		left: 50%;
		bottom: 0;
		transform: translateX(-50%);
		width: 100%;
		max-width: 480px;
		height: calc(var(--nav-height) + var(--safe-bottom));
		padding-bottom: var(--safe-bottom);
		background: rgba(6, 10, 24, 0.92);
		backdrop-filter: blur(18px);
		-webkit-backdrop-filter: blur(18px);
		border-top: 1px solid var(--border-subtle);
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		z-index: 40;
	}

	.nav-item {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4px;
		color: var(--text-muted);
		font-size: 0.7rem;
		font-weight: 500;
		transition: color 0.15s ease;
	}

	.nav-item.active {
		color: var(--gold-300);
		font-weight: 600;
	}
</style>
