<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { Play, Square, MessageCircle, Wifi } from 'lucide-svelte';
	import SpeedArcGauge from '#lib/components/SpeedArcGauge.svelte';
	import { runSpeedTest, type SpeedProgress } from '#lib/services/speedtest.ts';
	import { speedHistory } from '#lib/stores/speedHistory.svelte.ts';
	import { networkState } from '#lib/stores/network.svelte.ts';
	import { openWhatsApp } from '#lib/utils/whatsapp.ts';

	let controller: AbortController | null = null;

	let progress = $state<SpeedProgress>({
		phase: 'idle',
		liveMbps: 0,
		pingMs: null,
		jitterMs: null,
		downloadMbps: null,
		uploadMbps: null
	});

	onMount(() => {
		speedHistory.load();
		const last = speedHistory.latest;
		if (last) {
			progress = {
				phase: 'done',
				liveMbps: last.downloadMbps,
				pingMs: last.pingMs,
				jitterMs: last.jitterMs,
				downloadMbps: last.downloadMbps,
				uploadMbps: last.uploadMbps
			};
		}
	});

	onDestroy(() => {
		controller?.abort();
	});

	const isRunning = $derived(
		progress.phase === 'ping' || progress.phase === 'download' || progress.phase === 'upload'
	);

	const statusLabel = $derived.by(() => {
		if (progress.phase === 'ping') return 'Medindo latência';
		if (progress.phase === 'download') return 'Testando download';
		if (progress.phase === 'upload') return 'Testando upload';
		if (progress.phase === 'error') return 'Erro no teste';
		if (progress.phase === 'done' && progress.downloadMbps !== null) {
			if (progress.downloadMbps >= 300) return 'Excelente';
			if (progress.downloadMbps >= 100) return 'Ótima conexão';
			return 'Abaixo do ideal';
		}
		return 'Pronto para testar';
	});

	const statusOk = $derived.by(() => {
		if (progress.phase === 'error') return false;
		if (progress.phase === 'done' && progress.downloadMbps !== null) {
			return progress.downloadMbps >= 100;
		}
		return true;
	});

	async function startTest() {
		if (isRunning) {
			controller?.abort();
			return;
		}

		controller = new AbortController();
		const result = await runSpeedTest(controller.signal, (next) => {
			progress = next;
		});

		if (
			result.phase === 'done' &&
			result.downloadMbps !== null &&
			result.uploadMbps !== null &&
			result.pingMs !== null &&
			result.jitterMs !== null
		) {
			speedHistory.add({
				downloadMbps: result.downloadMbps,
				uploadMbps: result.uploadMbps,
				pingMs: result.pingMs,
				jitterMs: result.jitterMs,
				connectionType: networkState.label
			});
		}
	}

	function sendToSupport() {
		const down = progress.downloadMbps ?? '--';
		const up = progress.uploadMbps ?? '--';
		const ping = progress.pingMs ?? '--';
		const netDetails = [networkState.label, networkState.bandLabel, networkState.ipAddress]
			.filter(Boolean)
			.join(' · ');
		const msg = `Olá! Fiz um teste de velocidade no app da Altalink:\n• Rede: ${netDetails}\n• Download: ${down} Mbps\n• Upload: ${up} Mbps\n• Ping: ${ping} ms\n\nPreciso de ajuda com minha conexão.`;
		openWhatsApp(msg);
	}
</script>

<header class="page-head">
	<div>
		<span class="eyebrow">ALTALINK SPEEDTEST</span>
		<h1>Velocidade</h1>
	</div>
	<div class="net-chip">
		<Wifi size={14} color="var(--gold-300)" />
		<span>{networkState.label}</span>
	</div>
</header>

<section class="bento-card bento-card-gold gauge-card">
	<SpeedArcGauge
		valueMbps={progress.liveMbps}
		maxMbps={1000}
		phase={progress.phase}
		{statusLabel}
		{statusOk}
	/>

	<div class="metrics-row">
		<div class="metric-col">
			<span class="m-label">Download</span>
			<span class="m-val tabular">
				{progress.downloadMbps !== null ? `${progress.downloadMbps}` : '--'}
				<small>Mbps</small>
			</span>
		</div>
		<div class="metric-col">
			<span class="m-label">Upload</span>
			<span class="m-val tabular">
				{progress.uploadMbps !== null ? `${progress.uploadMbps}` : '--'}
				<small>Mbps</small>
			</span>
		</div>
		<div class="metric-col">
			<span class="m-label">Ping</span>
			<span class="m-val tabular">
				{progress.pingMs !== null ? `${progress.pingMs}` : '--'}
				<small>ms</small>
			</span>
		</div>
	</div>

	<button type="button" class="btn-gold full-btn" onclick={startTest}>
		{#if isRunning}
			<Square size={16} fill="currentColor" />
			<span>Parar teste</span>
		{:else}
			<Play size={16} fill="currentColor" />
			<span>{progress.phase === 'done' ? 'Testar novamente' : 'Iniciar teste'}</span>
		{/if}
	</button>
</section>

{#if progress.phase === 'error' && progress.errorMessage}
	<p class="error-note">{progress.errorMessage}</p>
{/if}

<button type="button" class="btn-ghost full-btn whatsapp-btn" onclick={sendToSupport}>
	<MessageCircle size={18} color="#4ade80" />
	<span>Enviar resultado para o suporte</span>
</button>

<style>
	.page-head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 22px;
	}

	.eyebrow {
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.14em;
		color: var(--gold-300);
	}

	h1 {
		margin: 4px 0 0;
		font-size: 1.55rem;
		font-weight: 800;
		letter-spacing: -0.02em;
	}

	.net-chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 0.78rem;
		font-weight: 600;
		color: var(--text-secondary);
		background: var(--bg-surface);
		border: 1px solid var(--border-subtle);
		padding: 7px 12px;
		border-radius: var(--radius-pill);
	}

	.gauge-card {
		text-align: center;
		padding: 28px 20px 24px;
	}

	.metrics-row {
		margin: 24px 0 26px;
		padding-top: 20px;
		border-top: 1px solid var(--border-subtle);
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
	}

	.metric-col {
		display: flex;
		flex-direction: column;
		gap: 5px;
	}

	.m-label {
		font-size: 0.78rem;
		color: var(--text-secondary);
	}

	.m-val {
		font-size: 1.15rem;
		font-weight: 700;
		color: var(--text-primary);
	}

	.m-val small {
		font-size: 0.7rem;
		font-weight: 600;
		color: var(--text-muted);
		margin-left: 2px;
	}

	.full-btn {
		width: 100%;
	}

	.error-note {
		margin: 14px 4px 0;
		font-size: 0.84rem;
		color: var(--status-err);
		text-align: center;
	}

	.whatsapp-btn {
		margin-top: 16px;
		padding: 14px 18px;
	}
</style>
