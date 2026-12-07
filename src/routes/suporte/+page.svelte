<script lang="ts">
	import {
		MessageCircle,
		WifiOff,
		Gauge,
		Receipt,
		ArrowRightLeft,
		CheckCircle2,
		Circle,
		ShieldCheck
	} from 'lucide-svelte';
	import { openWhatsApp, ALTALINK_PHONE_DISPLAY } from '#lib/utils/whatsapp.ts';
	import { CRM_INTEGRATION_READY } from '#lib/services/crm.ts';

	const quickTopics = [
		{
			id: 'sem-internet',
			title: 'Estou sem internet',
			desc: 'Queda total ou luz vermelha (LOS) no aparelho',
			icon: WifiOff,
			message: 'Olá! Estou sem conexão na minha internet Altalink e preciso de suporte técnico.'
		},
		{
			id: 'lentidao',
			title: 'Internet lenta ou oscilando',
			desc: 'Ajuda com Wi-Fi, alcance ou velocidade',
			icon: Gauge,
			message: 'Olá! Minha internet Altalink está lenta/oscilando. Podem verificar?'
		},
		{
			id: 'boleto',
			title: '2ª via de boleto / Financeiro',
			desc: 'Solicitar fatura atualizada ou Pix',
			icon: Receipt,
			message: 'Olá! Gostaria da 2ª via da minha fatura Altalink.'
		},
		{
			id: 'upgrade',
			title: 'Mudança de plano / Endereço',
			desc: 'Migrar para 1 Giga ou alterar instalação',
			icon: ArrowRightLeft,
			message: 'Olá! Gostaria de falar sobre mudança de plano ou endereço na Altalink.'
		}
	];

	let checklist = $state([
		{
			id: 'reboot',
			text: 'Desliguei o modem/ONU da tomada por 30 segundos e religuei',
			done: false
		},
		{
			id: 'cables',
			text: 'Verifiquei se o cabo de fibra e a fonte estão bem encaixados',
			done: false
		},
		{
			id: 'band',
			text: 'Testei conectado na rede Wi-Fi 5 GHz (mais rápida que a 2.4 GHz)',
			done: false
		}
	]);

	function toggleStep(id: string) {
		checklist = checklist.map((item) => (item.id === id ? { ...item, done: !item.done } : item));
	}
</script>

<header class="page-head">
	<span class="eyebrow">ATENDIMENTO ALTALINK</span>
	<h1>Suporte Rápido</h1>
</header>

<section class="bento-card bento-card-gold main-whatsapp">
	<div class="wa-top">
		<div>
			<div class="wa-title">Falar direto no WhatsApp</div>
			<div class="wa-sub tabular">Atendimento oficial · {ALTALINK_PHONE_DISPLAY}</div>
		</div>
		<span class="status-dot"></span>
	</div>
	<button
		type="button"
		class="btn-gold full-btn"
		onclick={() => openWhatsApp('Olá! Preciso de atendimento no suporte da Altalink.')}
	>
		<MessageCircle size={18} />
		<span>Abrir conversa no WhatsApp</span>
	</button>
</section>

<section class="topics-section">
	<div class="section-label">ATALHOS POR ASSUNTO</div>
	<div class="topics-grid">
		{#each quickTopics as topic (topic.id)}
			{@const Icon = topic.icon}
			<button
				type="button"
				class="bento-card bento-card-interactive topic-card"
				onclick={() => openWhatsApp(topic.message)}
			>
				<div class="topic-icon">
					<Icon size={18} color="var(--gold-300)" />
				</div>
				<div class="topic-title">{topic.title}</div>
				<div class="topic-desc">{topic.desc}</div>
			</button>
		{/each}
	</div>
</section>

<section class="bento-card checklist-card">
	<div class="section-label">VERIFICAÇÃO RÁPIDA ANTES DE CHAMAR</div>
	<div class="checklist-list">
		{#each checklist as item (item.id)}
			<button type="button" class="check-row" onclick={() => toggleStep(item.id)}>
				{#if item.done}
					<CheckCircle2 size={18} color="var(--status-ok)" />
				{:else}
					<Circle size={18} color="var(--text-muted)" />
				{/if}
				<span class:checked={item.done}>{item.text}</span>
			</button>
		{/each}
	</div>
</section>

<section class="bento-card crm-card">
	<div class="crm-head">
		<ShieldCheck size={18} color="var(--gold-300)" />
		<span>Área do Assinante (CRM)</span>
		<span class="soon-pill">{CRM_INTEGRATION_READY ? 'Conectado' : 'Em breve'}</span>
	</div>
	<p>
		Em breve você poderá consultar faturas, desbloqueio em confiança e status do seu contrato
		direto aqui pelo app. Enquanto isso, peça sua 2ª via pelo WhatsApp em 1 toque.
	</p>
</section>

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

	.main-whatsapp {
		margin-bottom: 16px;
	}

	.wa-top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		margin-bottom: 14px;
	}

	.wa-title {
		font-size: 1.05rem;
		font-weight: 700;
	}

	.wa-sub {
		margin-top: 3px;
		font-size: 0.8rem;
		color: var(--text-secondary);
	}

	.full-btn {
		width: 100%;
	}

	.topics-section {
		margin-bottom: 14px;
	}

	.section-label {
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.12em;
		color: var(--gold-300);
		margin-bottom: 10px;
	}

	.topics-grid {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 10px;
	}

	.topic-card {
		text-align: left;
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 14px;
	}

	.topic-icon {
		width: 34px;
		height: 34px;
		border-radius: 10px;
		background: rgba(212, 155, 84, 0.12);
		border: 1px solid var(--border-gold);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 4px;
	}

	.topic-title {
		font-size: 0.86rem;
		font-weight: 700;
		line-height: 1.25;
	}

	.topic-desc {
		font-size: 0.74rem;
		line-height: 1.35;
		color: var(--text-secondary);
	}

	.checklist-card {
		margin-bottom: 14px;
	}

	.checklist-list {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.check-row {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		text-align: left;
		font-size: 0.82rem;
		line-height: 1.4;
		color: var(--text-primary);
	}

	.check-row :global(svg) {
		flex-shrink: 0;
		margin-top: 1px;
	}

	.checked {
		color: var(--text-secondary);
		text-decoration: line-through;
	}

	.crm-head {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 0.9rem;
		font-weight: 700;
		margin-bottom: 8px;
	}

	.soon-pill {
		margin-left: auto;
		font-size: 0.68rem;
		font-weight: 600;
		color: var(--gold-300);
		background: rgba(212, 155, 84, 0.12);
		border: 1px solid var(--border-gold);
		padding: 3px 9px;
		border-radius: var(--radius-pill);
	}

	.crm-card p {
		margin: 0;
		font-size: 0.8rem;
		line-height: 1.45;
		color: var(--text-secondary);
	}
</style>
