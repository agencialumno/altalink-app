<script lang="ts">
	import { onMount } from 'svelte';
	import { Wifi, MessageCircle, Gauge, ArrowUpRight, Receipt } from 'lucide-svelte';
	import AltalinkLogo from '#lib/components/AltalinkLogo.svelte';
	import { networkState } from '#lib/stores/network.svelte.ts';
	import { speedHistory } from '#lib/stores/speedHistory.svelte.ts';
	import { authStore } from '#lib/stores/auth.svelte.ts';
	import { openWhatsApp, ALTALINK_PHONE_DISPLAY } from '#lib/utils/whatsapp.ts';

	onMount(() => {
		speedHistory.load();
		authStore.load();
	});

	const lastSpeed = $derived(speedHistory.latest);
	const ringOffset = $derived.by(() => {
		if (!lastSpeed) return 120;
		const ratio = Math.min(1, Math.max(0.12, lastSpeed.downloadMbps / 1000));
		return 163.36 * (1 - ratio);
	});
</script>

<header class="top-bar">
	<AltalinkLogo height={84} />

	<button
		type="button"
		class="icon-circle"
		aria-label="Falar no WhatsApp"
		onclick={() => openWhatsApp('Olá! Vim pelo app da Altalink e preciso de atendimento.')}
	>
		<MessageCircle size={18} />
	</button>
</header>

<section class="hero-copy">
	<h1>Internet à altura <span class="gold-text">do seu padrão.</span></h1>
</section>

<div class="bento-grid">
	<!-- Card 1: Último Teste -->
	<a href="/velocidade" class="bento-card bento-card-interactive metric-card">
		<div class="ring-wrap">
			<svg viewBox="0 0 64 64" class="ring-svg" aria-hidden="true">
				<circle cx="32" cy="32" r="26" class="ring-track" />
				<circle
					cx="32"
					cy="32"
					r="26"
					class="ring-fill"
					stroke-dasharray="163.36"
					stroke-dashoffset={ringOffset}
				/>
			</svg>
			<Gauge size={18} class="ring-icon" />
		</div>
		<div>
			<div class="metric-label">Último teste</div>
			<div class="metric-sub tabular">
				{lastSpeed ? `${lastSpeed.downloadMbps} Mbps` : 'Medir agora'}
			</div>
		</div>
	</a>

	<!-- Card 2: Rede Wi-Fi atual -->
	<button
		type="button"
		class="bento-card bento-card-interactive metric-card wifi-card"
		onclick={() => networkState.refreshWifiDetails(true)}
	>
		<div class="wifi-head">
			<div class="wifi-icon-box">
				<Wifi size={20} color="var(--gold-300)" />
			</div>
			<span class="status-dot" class:offline={!networkState.connected}></span>
		</div>
		<div>
			<div class="metric-label">{networkState.label}</div>
			<div class="metric-sub tabular">
				{#if !networkState.connected}
					Desconectado
				{:else if networkState.bandLabel || networkState.ipAddress}
					{[networkState.bandLabel, networkState.ipAddress].filter(Boolean).join(' · ')}
				{:else}
					Pronto para testar
				{/if}
			</div>
		</div>
	</button>

	<!-- Card 3: CTA principal para testar velocidade -->
	<a href="/velocidade" class="bento-card bento-card-gold bento-card-interactive speed-cta-card">
		<div class="speed-cta-head">
			<div>
				<span class="eyebrow">VELOCIDADE DA REDE</span>
				<h2>Testar conexão</h2>
			</div>
			<span class="arrow-badge">
				<ArrowUpRight size={18} />
			</span>
		</div>
		<p class="speed-cta-desc">
			Meça download, upload e ping na sua rede {networkState.label.toLowerCase()}.
		</p>
	</a>

	<!-- Card 4: 2ª Via de Boleto & PIX (login sob demanda MK-AUTH) -->
	<a href="/conta" class="bento-card bento-card-interactive support-row">
		<div class="support-left">
			<div class="invoice-icon">
				<Receipt size={20} color="var(--gold-300)" />
			</div>
			<div>
				<div class="support-title">
					{authStore.nextOpenInvoice
						? `Fatura ${authStore.nextOpenInvoice.amount}`
						: '2ª Via de Boleto & PIX'}
				</div>
				<div class="support-sub">
					{authStore.nextOpenInvoice
						? `Vence ${authStore.nextOpenInvoice.dueDate} · Copiar código ou PIX`
						: 'Baixar boleto, copiar código ou pagar via PIX'}
				</div>
			</div>
		</div>
		<ArrowUpRight size={18} color="var(--gold-300)" />
	</a>

	<!-- Card 5: Suporte WhatsApp -->
	<button
		type="button"
		class="bento-card bento-card-interactive support-row"
		onclick={() =>
			openWhatsApp('Olá! Estou no app da Altalink e gostaria de falar com o suporte.')}
	>
		<div class="support-left">
			<div class="support-icon">
				<MessageCircle size={20} />
			</div>
			<div>
				<div class="support-title">Suporte via WhatsApp</div>
				<div class="support-sub tabular">{ALTALINK_PHONE_DISPLAY}</div>
			</div>
		</div>
		<ArrowUpRight size={18} color="var(--gold-300)" />
	</button>
</div>

<style>
	.top-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 28px;
	}

	.icon-circle {
		width: 42px;
		height: 42px;
		border-radius: 50%;
		background: var(--bg-surface);
		border: 1px solid var(--border-subtle);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		color: var(--gold-300);
	}

	.hero-copy {
		margin-bottom: 24px;
	}

	h1 {
		margin: 0;
		font-size: 1.7rem;
		font-weight: 800;
		letter-spacing: -0.025em;
		line-height: 1.18;
	}

	.bento-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 14px;
	}

	.metric-card {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		min-height: 152px;
		text-align: left;
	}

	.wifi-card {
		width: 100%;
	}

	.ring-wrap {
		position: relative;
		width: 48px;
		height: 48px;
		display: grid;
		place-items: center;
	}

	.ring-svg {
		width: 48px;
		height: 48px;
		transform: rotate(-90deg);
	}

	.ring-track {
		fill: none;
		stroke: rgba(255, 255, 255, 0.08);
		stroke-width: 4.5;
	}

	.ring-fill {
		fill: none;
		stroke: var(--gold-300);
		stroke-width: 4.5;
		stroke-linecap: round;
	}

	:global(.ring-icon) {
		position: absolute;
		color: var(--gold-300);
	}

	.wifi-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
	}

	.wifi-icon-box {
		width: 44px;
		height: 44px;
		border-radius: 14px;
		background: rgba(212, 155, 84, 0.1);
		border: 1px solid var(--border-gold);
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}

	.status-dot.offline {
		background: var(--status-err);
		box-shadow: 0 0 8px rgba(239, 68, 68, 0.7);
	}

	.metric-label {
		font-size: 0.98rem;
		font-weight: 700;
		color: var(--text-primary);
	}

	.metric-sub {
		margin-top: 4px;
		font-size: 0.8rem;
		color: var(--text-secondary);
	}

	.speed-cta-card {
		grid-column: span 2;
		padding: 22px;
	}

	.speed-cta-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
	}

	.eyebrow {
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.14em;
		color: var(--gold-300);
	}

	.speed-cta-head h2 {
		margin: 6px 0 0;
		font-size: 1.25rem;
		font-weight: 700;
	}

	.arrow-badge {
		width: 38px;
		height: 38px;
		border-radius: 50%;
		background: var(--gold-gradient);
		color: #090d1b;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.speed-cta-desc {
		margin: 12px 0 0;
		font-size: 0.86rem;
		line-height: 1.5;
		color: var(--text-secondary);
	}

	.support-row {
		grid-column: span 2;
		display: flex;
		align-items: center;
		justify-content: space-between;
		text-align: left;
	}

	.support-left {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	.support-icon {
		width: 44px;
		height: 44px;
		border-radius: 14px;
		background: rgba(34, 197, 94, 0.12);
		border: 1px solid rgba(34, 197, 94, 0.28);
		color: #4ade80;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.invoice-icon {
		width: 44px;
		height: 44px;
		border-radius: 14px;
		background: rgba(212, 155, 84, 0.1);
		border: 1px solid var(--border-gold);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.support-title {
		font-size: 0.96rem;
		font-weight: 600;
	}

	.support-sub {
		margin-top: 3px;
		font-size: 0.8rem;
		color: var(--text-secondary);
	}
</style>
