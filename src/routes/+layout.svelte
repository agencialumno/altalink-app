<script lang="ts">
	import { onMount } from 'svelte';
	import { Capacitor } from '@capacitor/core';
	import { StatusBar, Style } from '@capacitor/status-bar';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import { networkState } from '#lib/stores/network.svelte.ts';
	import '#lib/styles/tokens.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(async () => {
		networkState.init();

		if (Capacitor.isNativePlatform()) {
			try {
				await StatusBar.setStyle({ style: Style.Dark });
				await StatusBar.setBackgroundColor({ color: '#060a18' });
			} catch {
				// Ignore on platforms where StatusBar is not customizable
			}
		}
	});
</script>

<svelte:head>
	<link rel="icon" type="image/png" href="/simbolo.png" />
	<link rel="apple-touch-icon" href="/simbolo.png" />
</svelte:head>

<div class="app-shell">
	<main class="app-main">
		{@render children()}
	</main>
	<BottomNav />
</div>

<style>
	.app-shell {
		min-height: 100dvh;
		max-width: 480px;
		margin: 0 auto;
		background:
			radial-gradient(90% 38% at 50% 0%, rgba(212, 155, 84, 0.09) 0%, transparent 70%),
			var(--bg-canvas);
		position: relative;
	}

	.app-main {
		padding: calc(20px + var(--safe-top)) 20px calc(var(--nav-height) + var(--safe-bottom) + 28px);
	}
</style>
