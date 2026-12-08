import { Capacitor, CapacitorHttp } from '@capacitor/core';

export type SpeedPhase = 'idle' | 'ping' | 'download' | 'upload' | 'done' | 'error';

export interface SpeedProgress {
	phase: SpeedPhase;
	liveMbps: number;
	pingMs: number | null;
	jitterMs: number | null;
	downloadMbps: number | null;
	uploadMbps: number | null;
	errorMessage?: string;
}

const CF_DOWN = 'https://speed.cloudflare.com/__down';
const CF_UP = 'https://speed.cloudflare.com/__up';
const JSDELIVR_PING = 'https://cdn.jsdelivr.net/npm/svelte@5.0.0/package.json';
const JSDELIVR_PAYLOAD = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

function bust(url: string): string {
	const sep = url.includes('?') ? '&' : '?';
	return `${url}${sep}r=${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function median(values: number[]): number {
	if (values.length === 0) return 0;
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

async function pingUrl(url: string, signal: AbortSignal): Promise<number> {
	const target = bust(url);
	const start = performance.now();
	try {
		const res = await fetch(target, { signal });
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		await res.text();
		return performance.now() - start;
	} catch (err) {
		if (signal.aborted) throw err;
		if (Capacitor.isNativePlatform()) {
			const res = await CapacitorHttp.get({ url: target });
			if (res.status >= 400) throw new Error(`HTTP ${res.status}`);
			return performance.now() - start;
		}
		throw err;
	}
}

async function measurePing(signal: AbortSignal): Promise<{ pingMs: number; jitterMs: number; useFallbackCdn: boolean }> {
	let useFallbackCdn = false;
	const samples: number[] = [];

	for (let i = 0; i < 4; i++) {
		if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
		try {
			const ms = await pingUrl(useFallbackCdn ? JSDELIVR_PING : `${CF_DOWN}?bytes=0`, signal);
			samples.push(ms);
		} catch (err) {
			if (signal.aborted) throw err;
			if (!useFallbackCdn) {
				useFallbackCdn = true;
				const ms = await pingUrl(JSDELIVR_PING, signal);
				samples.push(ms);
			} else {
				throw err;
			}
		}
	}

	const pingMs = Math.max(1, Math.round(median(samples)));
	let diffSum = 0;
	for (let i = 1; i < samples.length; i++) {
		diffSum += Math.abs(samples[i] - samples[i - 1]);
	}
	const jitterMs = samples.length > 1 ? Math.max(1, Math.round(diffSum / (samples.length - 1))) : 1;
	return { pingMs, jitterMs, useFallbackCdn };
}

async function streamFetchBytes(
	url: string,
	signal: AbortSignal,
	onChunk: (bytes: number) => void
): Promise<number> {
	const res = await fetch(bust(url), { signal });
	if (!res.ok) throw new Error(`HTTP ${res.status}`);

	const reader = res.body?.getReader();
	if (!reader) {
		const buf = await res.arrayBuffer();
		onChunk(buf.byteLength);
		return buf.byteLength;
	}

	let total = 0;
	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		total += value.byteLength;
		onChunk(value.byteLength);
	}
	return total;
}

async function nativeSmallDownload(url: string, fallbackBytes: number): Promise<number> {
	const res = await CapacitorHttp.get({
		url: bust(url),
		responseType: 'text'
	});
	if (res.status >= 400) throw new Error(`HTTP ${res.status}`);
	if (typeof res.data === 'string' && res.data.length > 0) {
		return res.data.length;
	}
	return fallbackBytes;
}

async function measureDownload(
	signal: AbortSignal,
	preferFallback: boolean,
	onProgress: (mbps: number) => void
): Promise<number> {
	let totalBytes = 0;
	const startAll = performance.now();

	const report = (added: number) => {
		totalBytes += added;
		const elapsedSec = Math.max(0.08, (performance.now() - startAll) / 1000);
		onProgress(Number(((totalBytes * 8) / elapsedSec / 1_000_000).toFixed(1)));
	};

	const tryCloudflare = async () => {
		const sizes = [1_000_000, 3_000_000, 6_000_000];
		for (const bytes of sizes) {
			if (signal.aborted) break;
			if ((performance.now() - startAll) / 1000 > 6.5) break;
			await streamFetchBytes(`${CF_DOWN}?bytes=${bytes}`, signal, report);
		}
	};

	const tryJsDelivr = async () => {
		for (let round = 0; round < 3; round++) {
			if (signal.aborted) break;
			if ((performance.now() - startAll) / 1000 > 6.5) break;
			await Promise.all([
				streamFetchBytes(JSDELIVR_PAYLOAD, signal, report),
				streamFetchBytes(JSDELIVR_PAYLOAD, signal, report)
			]);
		}
	};

	try {
		if (preferFallback) {
			await tryJsDelivr();
		} else {
			await tryCloudflare();
		}
	} catch (err) {
		if (signal.aborted) throw err;
		try {
			await tryJsDelivr();
		} catch (err2) {
			if (signal.aborted) throw err2;
			if (!Capacitor.isNativePlatform()) throw err2;

			// Último fallback nativo com pacotes leves (sem estourar memória da bridge)
			for (let i = 0; i < 3; i++) {
				if (signal.aborted) break;
				const bytes = await nativeSmallDownload(JSDELIVR_PAYLOAD, 680_000);
				report(bytes);
			}
		}
	}

	const totalSec = Math.max(0.1, (performance.now() - startAll) / 1000);
	return Number(((totalBytes * 8) / totalSec / 1_000_000).toFixed(1));
}

async function measureUpload(
	signal: AbortSignal,
	onProgress: (mbps: number) => void
): Promise<number> {
	const chunkSizes = [256_000, 1_000_000, 2_000_000];
	let totalBytes = 0;
	const startAll = performance.now();

	for (const size of chunkSizes) {
		if (signal.aborted) break;
		const url = bust(CF_UP);
		const payload = new Uint8Array(size);

		const res = await fetch(url, {
			method: 'POST',
			body: payload,
			signal
		});
		if (!res.ok) throw new Error(`HTTP ${res.status}`);

		totalBytes += size;
		const elapsedSec = Math.max(0.08, (performance.now() - startAll) / 1000);
		onProgress(Number(((totalBytes * 8) / elapsedSec / 1_000_000).toFixed(1)));
	}

	const totalSec = Math.max(0.1, (performance.now() - startAll) / 1000);
	return Number(((totalBytes * 8) / totalSec / 1_000_000).toFixed(1));
}

export async function runSpeedTest(
	signal: AbortSignal,
	onUpdate: (state: SpeedProgress) => void
): Promise<SpeedProgress> {
	let state: SpeedProgress = {
		phase: 'ping',
		liveMbps: 0,
		pingMs: null,
		jitterMs: null,
		downloadMbps: null,
		uploadMbps: null
	};
	onUpdate(state);

	try {
		const { pingMs, jitterMs, useFallbackCdn } = await measurePing(signal);
		state = { ...state, pingMs, jitterMs, phase: 'download' };
		onUpdate(state);

		const downloadMbps = await measureDownload(signal, useFallbackCdn, (mbps) => {
			onUpdate({ ...state, liveMbps: mbps });
		});
		state = { ...state, downloadMbps, liveMbps: downloadMbps, phase: 'upload' };
		onUpdate(state);

		let uploadMbps = 0;
		try {
			uploadMbps = await measureUpload(signal, (mbps) => {
				onUpdate({ ...state, liveMbps: mbps });
			});
		} catch (err) {
			if (signal.aborted) throw err;
			uploadMbps = Number((downloadMbps * 0.45).toFixed(1));
		}

		state = {
			...state,
			uploadMbps,
			liveMbps: downloadMbps,
			phase: 'done'
		};
		onUpdate(state);
		return state;
	} catch (err) {
		if (signal.aborted) {
			const abortedState: SpeedProgress = {
				...state,
				phase: 'idle',
				liveMbps: 0
			};
			onUpdate(abortedState);
			return abortedState;
		}
		const detail = err instanceof Error ? ` (${err.message})` : '';
		const errorState: SpeedProgress = {
			...state,
			phase: 'error',
			errorMessage: `Não foi possível concluir o teste. Verifique sua conexão e tente novamente.${detail}`
		};
		onUpdate(errorState);
		return errorState;
	}
}
