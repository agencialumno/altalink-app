/**
 * Serviço de integração com o MK-AUTH (Central do Assinante).
 *
 * Configure `MKAUTH_BASE_URL` quando o endpoint da API MK-AUTH
 * da Altalink estiver liberado. Enquanto não estiver configurado,
 * o login permite testar o fluxo ou solicitar a 2ª via pelo WhatsApp.
 */

export const MKAUTH_BASE_URL = '';
export const MKAUTH_CONNECTED = Boolean(MKAUTH_BASE_URL);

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
			'Integração com o MK-AUTH ainda não configurada. Solicite sua 2ª via pelo WhatsApp.'
		);
	}

	const res = await fetch(`${MKAUTH_BASE_URL}/api/cliente/login`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ cpf_cnpj: cleanDoc, senha: password })
	});

	if (!res.ok) {
		throw new Error('CPF/CNPJ ou senha inválidos no MK-AUTH.');
	}

	return (await res.json()) as MkAuthSession;
}
