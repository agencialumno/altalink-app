/**
 * Vercel Serverless Function — Proxy seguro para a API do MK-AUTH.
 *
 * Variáveis de ambiente necessárias na Vercel:
 * - MKAUTH_BASE_URL       (ex.: https://central.altalinkinternet.com.br)
 * - MKAUTH_CLIENT_ID      (Client ID da API do MK-AUTH)
 * - MKAUTH_CLIENT_SECRET  (Client Secret da API do MK-AUTH)
 */

import { createHash } from 'node:crypto';

function passwordMatches(input: string, record: any): boolean {
	const candidates = [record?.senhacentral, record?.senha_central, record?.senha]
		.map((v) => (v === undefined || v === null ? '' : String(v).trim()))
		.filter((v) => v.length > 0 && !/^\*+$/.test(v));

	if (candidates.length === 0) return true;

	const md5 = createHash('md5').update(input).digest('hex');
	const sha1 = createHash('sha1').update(input).digest('hex');
	const sha256 = createHash('sha256').update(input).digest('hex');

	return candidates.some((stored) => {
		const lower = stored.toLowerCase();
		if (/^[a-f0-9]{32}$/.test(lower)) return md5 === lower;
		if (/^[a-f0-9]{40}$/.test(lower)) return sha1 === lower;
		if (/^[a-f0-9]{64}$/.test(lower)) return sha256 === lower;
		return stored === input;
	});
}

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
		const debugMode = Boolean(body.debug);
		const debugLog: Array<{ step: string; status: number; preview: string }> = [];

		const trackedFetch = async (step: string, url: string, init?: RequestInit) => {
			const resp = await fetch(url, init);
			const text = await resp.text();
			if (debugMode) {
				debugLog.push({ step, status: resp.status, preview: text.slice(0, 220) });
			}
			let json: any = null;
			try {
				json = JSON.parse(text);
			} catch {
				json = null;
			}
			return { ok: resp.ok, status: resp.status, json, text };
		};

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

		// 1. Buscar cliente por CPF/CNPJ
		let customerName = 'Assinante Altalink';
		let clientLogin = '';

		const clientCandidates = [
			`${baseUrl}/api/cliente/show/${cpfCnpj}`,
			`${baseUrl}/api/cliente/cpf/${cpfCnpj}`
		];

		for (const cUrl of clientCandidates) {
			try {
				const { ok, json: clientData } = await trackedFetch(`client:${cUrl}`, cUrl, { headers });
				if (!ok || !clientData) continue;
				const record = Array.isArray(clientData)
					? clientData[0]
					: clientData?.dados?.[0] ?? clientData?.cliente ?? clientData;
				if (record && (record.nome || record.razao || record.login)) {
					customerName = record.nome || record.razao || customerName;
					clientLogin = record.login || '';
					if (senha && !passwordMatches(senha, record)) {
						return res.status(401).json({
							error: 'CPF/CNPJ ou senha inválidos.',
							...(debugMode
								? {
										pwdMeta: {
											senhaLen: record.senha ? String(record.senha).length : 0,
											senhaPrefix: record.senha ? String(record.senha).slice(0, 4) : '',
											centralLen: record.senhacentral ? String(record.senhacentral).length : 0
										}
									}
								: {})
						});
					}
					break;
				}
			} catch {
				// Tenta próximo formato
			}
		}

		// Fallback: /api/cliente/listar filtrando por CPF/CNPJ sem máscara
		if (!clientLogin) {
			try {
				const { ok, json: listData } = await trackedFetch(
					'client:listar',
					`${baseUrl}/api/cliente/listar`,
					{ headers }
				);
				if (ok && listData) {
					const arr = Array.isArray(listData)
						? listData
						: listData?.clientes ?? listData?.dados ?? [];
					const found = Array.isArray(arr)
						? arr.find(
								(c: any) => String(c?.cpf_cnpj ?? c?.cpf ?? '').replace(/\D/g, '') === cpfCnpj
							)
						: null;
					if (found) {
						customerName = found.nome || found.razao || customerName;
						clientLogin = found.login || '';
						if (senha && !passwordMatches(senha, found)) {
							return res.status(401).json({ error: 'CPF/CNPJ ou senha inválidos.' });
						}
					}
				}
			} catch {
				// Ignora
			}
		}

		// 2. Buscar TODOS os títulos (abertos, vencidos e pagos)
		let rawTitles: MkAuthRawTitle[] = [];

		// Endpoint oficial documentado: POST /api/titulo/titulos
		try {
			const { ok, json: tJson } = await trackedFetch(
				'titulo:post',
				`${baseUrl}/api/titulo/titulos`,
				{
					method: 'POST',
					headers,
					body: JSON.stringify(
						clientLogin
							? { cpf_cnpj: [cpfCnpj], login: [clientLogin] }
							: { cpf_cnpj: [cpfCnpj] }
					)
				}
			);
			if (ok && tJson) {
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
				clientLogin ? `${baseUrl}/api/titulo/listar/${encodeURIComponent(clientLogin)}` : '',
				clientLogin ? `${baseUrl}/api/titulo/listar/login=${encodeURIComponent(clientLogin)}` : '',
				`${baseUrl}/api/titulo/aberto/${cpfCnpj}`,
				`${baseUrl}/api/titulo/vencido/${cpfCnpj}`,
				`${baseUrl}/api/titulo/pago/${cpfCnpj}`
			].filter(Boolean);

			const collected: MkAuthRawTitle[] = [];
			for (const url of getEndpoints) {
				try {
					const { ok, json: tJson } = await trackedFetch(`titulo:get:${url}`, url, { headers });
					if (!ok || !tJson) continue;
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
			invoices,
			...(debugMode ? { debug: debugLog } : {})
		});
	} catch (err) {
		const message = err instanceof Error ? err.message : 'Erro ao consultar MK-AUTH.';
		return res.status(502).json({ error: message });
	}
}
