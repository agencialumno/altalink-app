<script lang="ts">
	import { onMount } from 'svelte';
	import {
		ArrowLeft,
		Lock,
		Copy,
		Check,
		Download,
		QrCode,
		MessageCircle,
		LogOut
	} from 'lucide-svelte';
	import { authStore } from '#lib/stores/auth.svelte.ts';
	import {
		formatCpfCnpj,
		loginMkAuth,
		MKAUTH_CONNECTED
	} from '#lib/services/mkauth.ts';
	import { openWhatsApp } from '#lib/utils/whatsapp.ts';

	let cpfCnpj = $state('');
	let password = $state('');
	let loading = $state(false);
	let errorMsg = $state<string | null>(null);
	let copiedField = $state<string | null>(null);

	onMount(() => {
		authStore.load();
	});

	async function handleLogin(e: SubmitEvent) {
		e.preventDefault();
		errorMsg = null;
		loading = true;
		try {
			const session = await loginMkAuth(cpfCnpj, password);
			authStore.setSession(session);
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : 'Erro ao entrar.';
		} finally {
			loading = false;
		}
	}

	async function copyText(text: string, key: string) {
		try {
			await navigator.clipboard.writeText(text);
			copiedField = key;
			setTimeout(() => {
				if (copiedField === key) copiedField = null;
			}, 2200);
		} catch {
			// Fallback ignored
		}
	}
</script>

<header class="page-head">
	<a href="/" class="back-btn" aria-label="Voltar">
		<ArrowLeft size={18} />
	</a>
	<div>
		<span class="eyebrow">CENTRAL DO ASSINANTE · MK-AUTH</span>
		<h1>Boletos & PIX</h1>
	</div>
</header>

{#if !authStore.isLoggedIn}
	<section class="bento-card bento-card-gold login-card">
		<div class="login-icon">
			<Lock size={20} color="var(--gold-300)" />
		</div>
		<h2>Acesse suas faturas</h2>
		<p class="login-desc">
			Entre com o CPF/CNPJ do titular e sua senha da Central para baixar o boleto, copiar o
			código de barras ou pagar via PIX.
		</p>

		<form onsubmit={handleLogin} class="login-form">
			<label class="field">
				<span>CPF ou CNPJ</span>
				<input
					type="text"
					inputmode="numeric"
					placeholder="000.000.000-00"
					value={cpfCnpj}
					oninput={(e) => (cpfCnpj = formatCpfCnpj((e.currentTarget as HTMLInputElement).value))}
					required
				/>
			</label>

			<label class="field">
				<span>Senha</span>
				<input
					type="password"
					placeholder="Sua senha"
					bind:value={password}
					required
				/>
			</label>

			{#if errorMsg}
				<p class="error-msg">{errorMsg}</p>
			{/if}

			{#if !MKAUTH_CONNECTED}
				<div class="mkauth-note">
					Integração com o MK-AUTH em preparação. Assim que o servidor estiver conectado, suas
					faturas aparecerão aqui.
				</div>
			{/if}

			<button type="submit" class="btn-gold full-btn" disabled={loading}>
				<span>{loading ? 'Entrando...' : 'Entrar e ver boletos'}</span>
			</button>
		</form>
	</section>

	<button
		type="button"
		class="btn-ghost full-btn wa-fallback"
		onclick={() => openWhatsApp('Olá! Gostaria da 2ª via do meu boleto / código PIX Altalink.')}
	>
		<MessageCircle size={18} color="#4ade80" />
		<span>Pedir 2ª via pelo WhatsApp</span>
	</button>
{:else if authStore.session}
	<div class="session-bar bento-card">
		<div>
			<div class="customer-name">{authStore.session.customerName}</div>
			<div class="customer-doc tabular">{authStore.session.cpfCnpj}</div>
		</div>
		<button type="button" class="logout-btn" onclick={() => authStore.logout()}>
			<LogOut size={16} />
			<span>Sair</span>
		</button>
	</div>

	<div class="invoices-list">
		{#if authStore.session.invoices.length === 0}
			<div class="bento-card">
				<div class="customer-name">Nenhuma fatura encontrada</div>
				<div class="customer-doc">Não localizamos títulos para este CPF/CNPJ.</div>
			</div>
		{/if}

		{#each authStore.session.invoices as inv (inv.id)}
			<article
				class="bento-card invoice-card"
				class:bento-card-gold={inv.status !== 'pago'}
			>
				<div class="inv-top">
					<div>
						<span class="inv-due">Vencimento {inv.dueDate}</span>
						<div class="inv-amount tabular">{inv.amount}</div>
					</div>
					<span
						class="inv-status"
						class:inv-late={inv.status === 'vencido'}
						class:inv-paid={inv.status === 'pago'}
					>
						{inv.status === 'pago'
							? 'Pago'
							: inv.status === 'vencido'
								? 'Vencido'
								: 'Em aberto'}
					</span>
				</div>

				<div class="inv-actions">
					{#if inv.status !== 'pago' && inv.barcode}
						<button
							type="button"
							class="btn-gold full-btn"
							onclick={() => copyText(inv.barcode, `bar-${inv.id}`)}
						>
							{#if copiedField === `bar-${inv.id}`}
								<Check size={16} />
								<span>Código do boleto copiado!</span>
							{:else}
								<Copy size={16} />
								<span>Copiar código do boleto</span>
							{/if}
						</button>
					{/if}

					<div class="inv-row-2">
						{#if inv.status !== 'pago' && inv.pixCopyPaste}
							<button
								type="button"
								class="btn-ghost"
								onclick={() => copyText(inv.pixCopyPaste, `pix-${inv.id}`)}
							>
								{#if copiedField === `pix-${inv.id}`}
									<Check size={16} color="var(--status-ok)" />
									<span>PIX copiado</span>
								{:else}
									<QrCode size={16} color="var(--gold-300)" />
									<span>Copiar PIX</span>
								{/if}
							</button>
						{/if}

						<a href={inv.pdfUrl} target="_blank" rel="noopener noreferrer" class="btn-ghost">
							<Download size={16} color="var(--gold-300)" />
							<span>Baixar PDF</span>
						</a>
					</div>
				</div>
			</article>
		{/each}
	</div>
{/if}

<style>
	.page-head {
		display: flex;
		align-items: center;
		gap: 14px;
		margin-bottom: 22px;
	}

	.back-btn {
		width: 40px;
		height: 40px;
		border-radius: 50%;
		background: var(--bg-surface);
		border: 1px solid var(--border-subtle);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.eyebrow {
		font-size: 0.66rem;
		font-weight: 700;
		letter-spacing: 0.13em;
		color: var(--gold-300);
	}

	h1 {
		margin: 3px 0 0;
		font-size: 1.45rem;
		font-weight: 800;
	}

	.login-card {
		padding: 24px 20px;
	}

	.login-icon {
		width: 44px;
		height: 44px;
		border-radius: 14px;
		background: rgba(212, 155, 84, 0.12);
		border: 1px solid var(--border-gold);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 14px;
	}

	h2 {
		margin: 0;
		font-size: 1.2rem;
		font-weight: 700;
	}

	.login-desc {
		margin: 8px 0 18px;
		font-size: 0.85rem;
		line-height: 1.48;
		color: var(--text-secondary);
	}

	.login-form {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--text-secondary);
	}

	.field input {
		width: 100%;
		background: rgba(6, 10, 24, 0.7);
		border: 1px solid var(--border-subtle);
		border-radius: var(--radius-sm);
		padding: 13px 14px;
		color: var(--text-primary);
		font-size: 0.95rem;
		font-family: inherit;
		outline: none;
	}

	.field input:focus {
		border-color: var(--gold-300);
	}

	.error-msg {
		margin: 0;
		font-size: 0.82rem;
		color: var(--status-err);
	}

	.mkauth-note {
		font-size: 0.78rem;
		line-height: 1.45;
		color: var(--text-secondary);
		background: rgba(255, 255, 255, 0.04);
		border: 1px solid var(--border-subtle);
		border-radius: var(--radius-sm);
		padding: 10px 12px;
	}

	.full-btn {
		width: 100%;
	}

	.wa-fallback {
		margin-top: 14px;
		padding: 14px 18px;
	}

	.session-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 14px;
	}

	.customer-name {
		font-size: 0.95rem;
		font-weight: 700;
	}

	.customer-doc {
		margin-top: 2px;
		font-size: 0.78rem;
		color: var(--text-secondary);
	}

	.logout-btn {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 0.8rem;
		color: var(--text-secondary);
		padding: 8px 12px;
		border-radius: var(--radius-pill);
		border: 1px solid var(--border-subtle);
	}

	.invoices-list {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.inv-top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		margin-bottom: 16px;
	}

	.inv-due {
		font-size: 0.78rem;
		color: var(--text-secondary);
	}

	.inv-amount {
		margin-top: 4px;
		font-size: 1.5rem;
		font-weight: 800;
	}

	.inv-status {
		font-size: 0.72rem;
		font-weight: 700;
		padding: 4px 10px;
		border-radius: var(--radius-pill);
		background: rgba(212, 155, 84, 0.14);
		color: var(--gold-300);
		border: 1px solid var(--border-gold);
	}

	.inv-late {
		background: rgba(239, 68, 68, 0.14);
		color: #fca5a5;
		border-color: rgba(239, 68, 68, 0.35);
	}

	.inv-paid {
		background: rgba(34, 197, 94, 0.14);
		color: #86efac;
		border-color: rgba(34, 197, 94, 0.35);
	}

	.inv-actions {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.inv-row-2 {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 10px;
	}
</style>
