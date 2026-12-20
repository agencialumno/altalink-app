import { Capacitor, CapacitorHttp } from '@capacitor/core';

/**
 * URL do proxy seguro hospedado na Vercel (ex.: https://altalink-app.vercel.app).
 * Assim que você subir o projeto na Vercel e configurar as variáveis
 * MKAUTH_BASE_URL, MKAUTH_CLIENT_ID e MKAUTH_CLIENT_SECRET lá,
 * preencha a URL abaixo (ou defina PUBLIC_MKAUTH_PROXY_URL no .env).
 */
export const MKAUTH_PROXY_URL = 'https://altalink-app-yvks.vercel.app';
export const MKAUTH_CONNECTED = Boolean(MKAUTH_PROXY_URL);

export interface MkAuthInvoice {
	id: string;
	dueDate: string;
	amount: string;
	status: 'aberto' | 'vencido' | 'pago';
	barcode: string;
	pixCopyPaste: string;
	pdfUrl: string;
}

export interface MkAuthSession {
	customerName: string;
	cpfCnpj: string;
	invoices: MkAuthInvoice[];
}

export function formatCpfCnpj(raw: string): string {
	const digits = raw.replace(/\D/g, '').slice(0, 14);
	if (digits.length <= 11) {
		return digits
			.replace(/(\d{3})(\d)/, '$1.$2')
			.replace(/(\d{3})(\d)/, '$1.$2')
			.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
	}
	return digits
		.replace(/^(\d{2})(\d)/, '$1.$2')
		.replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
		.replace(/\.(\d{3})(\d)/, '.$1/$2')
		.replace(/(\d{4})(\d)/, '$1-$2');
}

export async function loginMkAuth(cpfCnpj: string, password: string): Promise<MkAuthSession> {
	const cleanDoc = cpfCnpj.replace(/\D/g, '');
	if (cleanDoc.length < 11) {
		throw new Error('Informe um CPF ou CNPJ válido.');
	}
	if (!password.trim()) {
		throw new Error('Informe sua senha da Central do Assinante.');
	}

	if (!MKAUTH_CONNECTED) {
		throw new Error(
			'Defina a URL do proxy Vercel em MKAUTH_PROXY_URL após publicar na Vercel.'
		);
	}

	const endpoint = `${MKAUTH_PROXY_URL.replace(/\/+$/, '')}/api/mkauth/login`;
	const payload = { cpf_cnpj: cleanDoc, senha: password };

	if (Capacitor.isNativePlatform()) {
		const res = await CapacitorHttp.post({
			url: endpoint,
			headers: { 'Content-Type': 'application/json' },
			data: payload
		});
		if (res.status >= 400) {
			throw new Error(res.data?.error || 'Não foi possível consultar suas faturas.');
		}
		return res.data as MkAuthSession;
	}

	const res = await fetch(endpoint, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(payload)
	});

	const data = await res.json();
	if (!res.ok) {
		throw new Error(data?.error || 'Não foi possível consultar suas faturas.');
	}

	return data as MkAuthSession;
}
