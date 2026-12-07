<script lang="ts">
	import { Wifi, Tv, MessageCircle, Sparkles, MonitorSmartphone, Users, PlayCircle } from 'lucide-svelte';
	import { MAIN_PLANS, HIGH_SPEED_BASE, GIGA_COMBOS } from '#lib/data/plans.ts';
	import { openWhatsApp } from '#lib/utils/whatsapp.ts';

	let selectedComboId = $state<string>('power-elite');

	const selectedCombo = $derived(
		GIGA_COMBOS.find((c) => c.id === selectedComboId) ?? GIGA_COMBOS[2]
	);

	function hirePlan(planLabel: string, price: string) {
		openWhatsApp(
			`Olá! Vim pelo app da Altalink e tenho interesse no plano *${planLabel}* (${price}/mês).`
		);
	}
</script>

<header class="page-head">
	<span class="eyebrow">ESCOLHA A VELOCIDADE DA SUA CASA</span>
	<h1>Planos & TV</h1>
</header>

<div class="plans-stack">
	{#each MAIN_PLANS as plan (plan.id)}
		<article class="bento-card plan-card">
			<div class="plan-top">
				<div>
					<span class="plan-name">{plan.name}</span>
					<div class="plan-speed tabular">{plan.speed}</div>
				</div>
				<div class="plan-price-wrap tabular">
					<span class="plan-price">{plan.price}</span>
					<span class="plan-period">/mês</span>
				</div>
			</div>

			{#if plan.channels}
				<div class="channels-row">
					<Tv size={14} color="var(--gold-300)" />
					<span>{plan.channels}</span>
				</div>
			{/if}

			<div class="tags-row">
				{#each plan.highlights as tag}
					<span class="channel-tag">{tag}</span>
				{/each}
				<span class="more-tag">e muito mais</span>
			</div>

			<button
				type="button"
				class="btn-ghost full-btn"
				onclick={() => hirePlan(`${plan.name} ${plan.speed} (${plan.channels})`, plan.price)}
			>
				<MessageCircle size={16} color="#4ade80" />
				<span>Assinar / Upgrade no WhatsApp</span>
			</button>
		</article>
	{/each}

	<!-- High Speed 1 Giga + Combos -->
	<article class="bento-card bento-card-gold giga-card">
		<div class="wifi6-badge">
			<Wifi size={13} />
			<span>MODEM WI-FI 6</span>
		</div>

		<div class="plan-top">
			<div>
				<span class="plan-name gold-text">{HIGH_SPEED_BASE.name}</span>
				<div class="plan-speed giga-speed tabular">{HIGH_SPEED_BASE.speed}</div>
			</div>
			<div class="plan-price-wrap tabular">
				<span class="plan-price">{HIGH_SPEED_BASE.price}</span>
				<span class="plan-period">/mês · só internet</span>
			</div>
		</div>

		<div class="combo-divider">SELECIONE O COMBO DE TV IDEAL</div>

		<div class="combos-list">
			{#each GIGA_COMBOS as combo (combo.id)}
				{@const active = combo.id === selectedComboId}
				<button
					type="button"
					class="combo-item"
					class:combo-active={active}
					onclick={() => (selectedComboId = combo.id)}
				>
					<div class="combo-info">
						<div class="combo-title">
							<span>{combo.name}</span>
							<small>{combo.channels}</small>
						</div>
						<div class="combo-tags">{combo.highlights.join(' · ')}</div>
					</div>
					<div class="combo-price tabular">{combo.price}</div>
				</button>
			{/each}
		</div>

		<div class="giga-actions">
			<button
				type="button"
				class="btn-gold full-btn"
				onclick={() =>
					hirePlan(`HIGH SPEED 1 GIGA + ${selectedCombo.name} (${selectedCombo.channels})`, selectedCombo.price)}
			>
				<MessageCircle size={17} />
				<span>Assinar 1 Giga + {selectedCombo.name}</span>
			</button>
			<button
				type="button"
				class="btn-ghost full-btn"
				onclick={() => hirePlan('HIGH SPEED 1 GIGA (Só Internet)', HIGH_SPEED_BASE.price)}
			>
				<span>Quero 1 Giga só internet ({HIGH_SPEED_BASE.price})</span>
			</button>
		</div>
	</article>

	<!-- HBO Max Callout -->
	<button
		type="button"
		class="bento-card bento-card-interactive hbo-card"
		onclick={() =>
			openWhatsApp('Olá! Gostaria de saber como incluir HBO Max no meu plano Altalink.')}
	>
		<div class="hbo-left">
			<span class="hbo-pill">HBO max</span>
			<div>
				<div class="hbo-title">Quer HBO Max no seu plano?</div>
				<div class="hbo-sub">Consulte condições especiais pelo WhatsApp</div>
			</div>
		</div>
		<Sparkles size={18} color="var(--gold-300)" />
	</button>

	<!-- Benefícios TV -->
	<section class="bento-card perks-card">
		<div class="perk-item">
			<MonitorSmartphone size={16} color="var(--gold-300)" />
			<span>Até 4 telas: TV, celular e computador</span>
		</div>
		<div class="perk-item">
			<Users size={16} color="var(--gold-300)" />
			<span>Até 8 perfis, incluindo perfil Kids</span>
		</div>
		<div class="perk-item">
			<PlayCircle size={16} color="var(--gold-300)" />
			<span>Canais ao vivo e conteúdo sob demanda</span>
		</div>
	</section>
</div>

<style>
	.page-head {
		margin-bottom: 16px;
	}

	.eyebrow {
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.13em;
		color: var(--gold-300);
	}

	h1 {
		margin: 4px 0 0;
		font-size: 1.5rem;
		font-weight: 800;
		letter-spacing: -0.02em;
	}

	.plans-stack {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.plan-top {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 12px;
	}

	.plan-name {
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.14em;
		color: var(--gold-300);
	}

	.plan-speed {
		margin-top: 2px;
		font-size: 1.65rem;
		font-weight: 800;
		letter-spacing: -0.03em;
		line-height: 1.05;
	}

	.giga-speed {
		font-size: 1.9rem;
	}

	.plan-price-wrap {
		text-align: right;
	}

	.plan-price {
		font-size: 1.4rem;
		font-weight: 800;
		display: block;
		line-height: 1;
	}

	.plan-period {
		font-size: 0.72rem;
		color: var(--text-secondary);
	}

	.channels-row {
		margin-top: 12px;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--text-primary);
	}

	.tags-row {
		margin: 10px 0 14px;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		align-items: center;
	}

	.channel-tag {
		font-size: 0.72rem;
		font-weight: 600;
		padding: 4px 9px;
		border-radius: 8px;
		background: rgba(255, 255, 255, 0.06);
		border: 1px solid var(--border-subtle);
		color: var(--text-primary);
	}

	.more-tag {
		font-size: 0.72rem;
		color: var(--text-secondary);
		font-style: italic;
	}

	.full-btn {
		width: 100%;
	}

	.giga-card {
		position: relative;
		padding-top: 22px;
	}

	.wifi6-badge {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		background: var(--gold-gradient);
		color: #090d1b;
		font-size: 0.68rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		padding: 4px 10px;
		border-radius: var(--radius-pill);
		margin-bottom: 12px;
	}

	.combo-divider {
		margin: 16px 0 10px;
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.12em;
		color: var(--gold-300);
	}

	.combos-list {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-bottom: 14px;
	}

	.combo-item {
		width: 100%;
		text-align: left;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 11px 12px;
		border-radius: var(--radius-sm);
		background: rgba(6, 10, 24, 0.55);
		border: 1px solid var(--border-subtle);
		transition:
			border-color 0.15s ease,
			background-color 0.15s ease;
	}

	.combo-active {
		border-color: var(--gold-300);
		background: rgba(212, 155, 84, 0.12);
	}

	.combo-title {
		display: flex;
		align-items: baseline;
		gap: 6px;
		font-size: 0.88rem;
		font-weight: 700;
	}

	.combo-title small {
		font-size: 0.72rem;
		font-weight: 500;
		color: var(--gold-300);
	}

	.combo-tags {
		margin-top: 2px;
		font-size: 0.72rem;
		color: var(--text-secondary);
	}

	.combo-price {
		font-size: 0.96rem;
		font-weight: 800;
		white-space: nowrap;
	}

	.giga-actions {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.hbo-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		text-align: left;
		border-style: dashed;
		border-color: var(--border-gold);
	}

	.hbo-left {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.hbo-pill {
		background: #1d1246;
		border: 1px solid rgba(168, 85, 247, 0.45);
		color: #e9d5ff;
		font-size: 0.72rem;
		font-weight: 800;
		padding: 6px 10px;
		border-radius: 10px;
		white-space: nowrap;
	}

	.hbo-title {
		font-size: 0.9rem;
		font-weight: 700;
	}

	.hbo-sub {
		margin-top: 2px;
		font-size: 0.75rem;
		color: var(--text-secondary);
	}

	.perks-card {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.perk-item {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 0.82rem;
		color: var(--text-secondary);
	}
</style>
