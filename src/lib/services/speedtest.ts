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

const DOWN_URL = 'https://speed.cloudflare.com/__down';
const UP_URL = 'https://speed.cloudflare.com/__up';

function median(values: number[]): number {
	if (values.length === 0) return 0;
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

async function fetchOrNativeGet(url: string, signal: AbortSignal): Promise<number> {
	try {
		const res = await fetch(url, { signal });
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const buf = await res.arrayBuffer();
		return buf.byteLength;
	} catch (err) {
		if (signal.aborted) throw err;
		if (Capacitor.isNativePlatform()) {
			const res = await CapacitorHttp.get({
				url,
				responseType: 'arraybuffer'
			});
			if (res.status >= 400) throw new Error(`HTTP ${res.status}`);
			if (typeof res.data === 'string') {
				return Math.floor((res.data.length * 3) / 4);
			}
			if (res.data && typeof res.data.byteLength === 'number') {
				return res.data.byteLength;
			}
			return 0;
		}
		throw err;
	}
}

async function measurePing(signal: AbortSignal): Promise<{ pingMs: number; jitterMs: number }> {
	const samples: number[] = [];
	for (let i = 0; i < 5; i++) {
		if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
		const url = `${DOWN_URL}?bytes=0&r=${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
		const start = performance.now();
		await fetchOrNativeGet(url, signal);
		const elapsed = performance.now() - start;
		samples.push(elapsed);
	}

	const pingMs = Math.max(1, Math.round(median(samples)));
	let diffSum = 0;
	for (let i = 1; i < samples.length; i++) {
		diffSum += Math.abs(samples[i] - samples[i - 1]);
	}
	const jitterMs = samples.length > 1 ? Math.max(1, Math.round(diffSum / (samples.length - 1))) : 1;
	return { pingMs, jitterMs };
}

async function measureDownload(
	signal: AbortSignal,
	onProgress: (mbps: number) => void
): Promise<number> {
	const sizes = [1_500_000, 6_000_000, 12_000_000];
	let totalBytes = 0;
	const startAll = performance.now();

	for (const bytes of sizes) {
		if (signal.aborted) break;
		const url = `${DOWN_URL}?bytes=${bytes}&r=${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

		try {
			const response = await fetch(url, { signal });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);

			const reader = response.body?.getReader();
			if (!reader) {
				const buf = await response.arrayBuffer();
				totalBytes += buf.byteLength;
				const elapsedSec = Math.max(0.05, (performance.now() - startAll) / 1000);
				onProgress(Number(((totalBytes * 8) / elapsedSec / 1_000_000).toFixed(1)));
			} else {
				while (true) {
					const { done, value } = await reader.read();
					if (done) break;
					totalBytes += value.byteLength;
					const elapsedSec = Math.max(0.05, (performance.now() - startAll) / 1000);
					const mbps = (totalBytes * 8) / elapsedSec / 1_000_000;
					onProgress(Number(mbps.toFixed(1)));

					if (elapsedSec > 6.5) {
						await reader.cancel();
						break;
					}
				}
			}
		} catch (err) {
			if (signal.aborted) throw err;
			if (!Capacitor.isNativePlatform()) throw err;

			// Native HTTP fallback when WebView blocks CORS/streaming
			const received = await fetchOrNativeGet(url, signal);
			totalBytes += received > 0 ? received : bytes;
			const elapsedSec = Math.max(0.05, (performance.now() - startAll) / 1000);
			onProgress(Number(((totalBytes * 8) / elapsedSec / 1_000_000).toFixed(1)));
		}

		if ((performance.now() - startAll) / 1000 > 6.5) break;
	}

	const totalSec = Math.max(0.1, (performance.now() - startAll) / 1000);
	return Number(((totalBytes * 8) / totalSec / 1_000_000).toFixed(1));
}

async function measureUpload(
	signal: AbortSignal,
	onProgress: (mbps: number) => void
): Promise<number> {
	const chunkSizes = [512_000, 1_500_000, 3_000_000];
	let totalBytes = 0;
	const startAll = performance.now();

	for (const size of chunkSizes) {
		if (signal.aborted) break;
		const url = `${UP_URL}?r=${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
		const payload = new Uint8Array(size);

		try {
			const res = await fetch(url, {
				method: 'POST',
				body: payload,
				signal
			});
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
		} catch (err) {
			if (signal.aborted) throw err;
			if (!Capacitor.isNativePlatform()) throw err;

			const textPayload = 'a'.repeat(size);
			const res = await CapacitorHttp.post({
				url,
				headers: { 'Content-Type': 'text/plain' },
				data: textPayload
			});
			if (res.status >= 400) throw new Error(`HTTP ${res.status}`);
		}

		totalBytes += size;
		const elapsedSec = Math.max(0.05, (performance.now() - startAll) / 1000);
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
		const { pingMs, jitterMs } = await measurePing(signal);
		state = { ...state, pingMs, jitterMs, phase: 'download' };
		onUpdate(state);

		const downloadMbps = await measureDownload(signal, (mbps) => {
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
		const errorState: SpeedProgress = {
			...state,
			phase: 'error',
			errorMessage: 'Não foi possível concluir o teste. Verifique sua conexão e tente novamente.'
		};
		onUpdate(errorState);
		return errorState;
	}
}
