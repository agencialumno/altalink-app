/**
 * Vercel Serverless Function — Proxy seguro para a API do MK-AUTH.
 *
 * Variáveis de ambiente necessárias na Vercel:
 * - MKAUTH_BASE_URL       (ex.: https://central.altalinkinternet.com.br)
 * - MKAUTH_CLIENT_ID      (Client ID da API do MK-AUTH)
 * - MKAUTH_CLIENT_SECRET  (Client Secret da API do MK-AUTH)
 */

interface MkAuthRawTitle {
	id?: string | number;
	titulo?: string | number;
	uuid_lanc?: string;
	datavenc?: string;
	vencimento?: string;
	valor?: string | number;
	valortitul?: string | number;
	status?: string;
	linhadig?: string;
	linha_digitavel?: string;
	pix?: string;
	pix_qr?: string;
	qrcode?: string;
	link?: string;
	url?: string;
}

function setCorsHeaders(res: any) {
	res.setHeader('Access-Control-Allow-Origin', '*');
	res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
	res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function formatBrl(value: string | number | undefined): string {
	if (value === undefined || value === null || value === '') return 'R$ --';
	if (typeof value === 'string' && value.includes('R$')) return value;
	const num = Number(String(value).replace(',', '.'));
	if (Number.isNaN(num)) return String(value);
	return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(raw: string | undefined): string {
	if (!raw) return '--/--/----';
	const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
	if (isoMatch) {
		return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
	}
	return raw;
}

function normalizeStatus(raw: string | undefined): 'aberto' | 'vencido' | 'pago' {
	const s = (raw ?? '').toLowerCase();
	if (s.includes('pag') || s.includes('liquid')) return 'pago';
	if (s.includes('venc')) return 'vencido';
	return 'aberto';
}

async function getMkAuthToken(baseUrl: string, clientId: string, clientSecret: string): Promise<string> {
	const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

	// A maioria das versões do MK-AUTH gera o JWT em /api/ ou /api/token com Basic Auth
	const candidates = [`${baseUrl}/api/`, `${baseUrl}/api/token`];

	for (const url of candidates) {
		try {
			const resp = await fetch(url, {
				method: 'GET',
				headers: {
					Authorization: `Basic ${basic}`,
					Accept: 'application/json'
				}
			});
			if (!resp.ok) continue;

			const text = await resp.text();
			try {
				const json = JSON.parse(text);
				const token = json.token || json.jwt || json.access_token || json.data?.token;
				if (token) return String(token);
			} catch {
				const trimmed = text.trim().replace(/^"|"$/g, '');
				if (trimmed.split('.').length === 3) return trimmed;
			}
		} catch {
			// Tenta próximo candidato
		}
	}

	throw new Error('Não foi possível autenticar na API do MK-AUTH com as credenciais configuradas.');
}

export default async function handler(req: any, res: any) {
	setCorsHeaders(res);

	if (req.method === 'OPTIONS') {
		return res.status(200).end();
	}

	if (req.method !== 'POST') {
		return res.status(405).json({ error: 'Método não permitido.' });
	}

	const baseUrl = (process.env.MKAUTH_BASE_URL ?? '').replace(/\/+$/, '');
	const clientId = process.env.MKAUTH_CLIENT_ID ?? '';
	const clientSecret = process.env.MKAUTH_CLIENT_SECRET ?? '';

	try {
		const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body ?? {};
		const cpfCnpj = String(body.cpf_cnpj ?? '').replace(/\D/g, '');
		const senha = String(body.senha ?? '');

		if (cpfCnpj.length < 11) {
			return res.status(400).json({ error: 'Informe um CPF ou CNPJ válido.' });
		}

		// Modo demonstração para validação sem CPF real de cliente
		if (cpfCnpj === '00000000000') {
			return res.status(200).json({
				customerName: 'Cliente Demonstração Altalink',
				cpfCnpj: '000.000.000-00',
				invoices: [
					{
						id: 'DEMO-1024',
						dueDate: '25/12/2026',
						amount: 'R$ 129,90',
						status: 'aberto',
						barcode: '34191.79001 01043.510047 91020.150008 8 99990000012990',
						pixCopyPaste:
							'00020126580014br.gov.bcb.pix0136altalink-demo-pix-0000-0000-0000000000005204000053039865406129.905802BR5917ALTALINK INTERNET6014RIO DE JANEIRO62070503***6304ABCD',
						pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'
					}
				]
			});
		}

		if (!baseUrl || !clientId || !clientSecret) {
			return res.status(503).json({
				error: 'Variáveis MKAUTH_BASE_URL, MKAUTH_CLIENT_ID ou MKAUTH_CLIENT_SECRET não configuradas na Vercel.'
			});
		}

		const token = await getMkAuthToken(baseUrl, clientId, clientSecret);
		const headers = {
			Authorization: `Bearer ${token}`,
			Accept: 'application/json',
			'Content-Type': 'application/json'
		};

		// 1. Buscar cliente por CPF/CNPJ (rota oficial: /api/cliente/show/{cpf_cnpj})
		let customerName = 'Assinante Altalink';
		let clientLogin = '';

		const clientCandidates = [
			`${baseUrl}/api/cliente/show/${cpfCnpj}`,
			`${baseUrl}/api/cliente/cpf/${cpfCnpj}`
		];

		for (const cUrl of clientCandidates) {
			try {
				const clientRes = await fetch(cUrl, { headers });
				if (!clientRes.ok) continue;
				const clientData = await clientRes.json();
				const record = Array.isArray(clientData)
					? clientData[0]
					: clientData?.dados?.[0] ?? clientData?.cliente ?? clientData;
				if (record && (record.nome || record.razao || record.login)) {
					customerName = record.nome || record.razao || customerName;
					clientLogin = record.login || '';
					if (record.senha && senha && String(record.senha) !== senha) {
						return res.status(401).json({ error: 'CPF/CNPJ ou senha inválidos.' });
					}
					break;
				}
			} catch {
				// Tenta próximo formato
			}
		}

		// 2. Buscar TODOS os títulos (abertos, vencidos e pagos)
		let rawTitles: MkAuthRawTitle[] = [];

		// Endpoint oficial documentado: POST /api/titulo/titulos
		try {
			const postRes = await fetch(`${baseUrl}/api/titulo/titulos`, {
				method: 'POST',
				headers,
				body: JSON.stringify(
					clientLogin
						? { cpf_cnpj: [cpfCnpj], login: [clientLogin] }
						: { cpf_cnpj: [cpfCnpj] }
				)
			});
			if (postRes.ok) {
				const tJson = await postRes.json();
				const list = Array.isArray(tJson) ? tJson : tJson?.titulos ?? tJson?.dados ?? [];
				if (Array.isArray(list) && list.length > 0) {
					rawTitles = list;
				}
			}
		} catch {
			// Segue para fallbacks GET
		}

		// Fallback para versões que usam rotas GET por status ou login
		if (rawTitles.length === 0) {
			const getEndpoints = [
				clientLogin ? `${baseUrl}/api/titulo/listar/login=${encodeURIComponent(clientLogin)}` : '',
				`${baseUrl}/api/titulo/aberto/${cpfCnpj}`,
				`${baseUrl}/api/titulo/vencido/${cpfCnpj}`,
				`${baseUrl}/api/titulo/pago/${cpfCnpj}`
			].filter(Boolean);

			const collected: MkAuthRawTitle[] = [];
			for (const url of getEndpoints) {
				try {
					const tRes = await fetch(url, { headers });
					if (!tRes.ok) continue;
					const tJson = await tRes.json();
					const list = Array.isArray(tJson) ? tJson : tJson?.titulos ?? tJson?.dados ?? [];
					if (Array.isArray(list) && list.length > 0) {
						collected.push(...list);
					}
				} catch {
					// Continua
				}
			}
			rawTitles = collected;
		}

		const statusOrder = { vencido: 0, aberto: 1, pago: 2 } as const;

		const invoices = rawTitles
			.map((t, index) => {
				const id = String(t.id ?? t.titulo ?? t.uuid_lanc ?? index + 1);
				const status = normalizeStatus(t.status);
				return {
					id,
					dueDate: formatDate(t.datavenc ?? t.vencimento),
					amount: formatBrl(t.valortitul ?? t.valor),
					status,
					barcode: t.linhadig ?? t.linha_digitavel ?? '',
					pixCopyPaste: t.pix ?? t.pix_qr ?? t.qrcode ?? '',
					pdfUrl: t.link ?? t.url ?? `${baseUrl}/boleto/boleto.php?titulo=${encodeURIComponent(id)}`
				};
			})
			.sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);

		return res.status(200).json({
			customerName,
			cpfCnpj,
			invoices
		});
	} catch (err) {
		const message = err instanceof Error ? err.message : 'Erro ao consultar MK-AUTH.';
		return res.status(502).json({ error: message });
	}
}
