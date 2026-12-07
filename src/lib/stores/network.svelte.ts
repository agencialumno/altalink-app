import { Capacitor } from '@capacitor/core';
import { Network } from '@capacitor/network';
import { CapacitorWifi } from '@capgo/capacitor-wifi';

export type ConnectionKind = 'wifi' | 'cellular' | 'none' | 'unknown';

class NetworkState {
	connected = $state(true);
	connectionType = $state<ConnectionKind>('wifi');
	ssid = $state<string | null>(null);
	ipAddress = $state<string | null>(null);
	frequencyMhz = $state<number | null>(null);
	linkSpeedMbps = $state<number | null>(null);
	initialized = $state(false);

	label = $derived.by(() => {
		if (!this.connected || this.connectionType === 'none') return 'Sem conexão';
		if (this.connectionType === 'wifi') {
			return this.ssid || 'Wi-Fi';
		}
		if (this.connectionType === 'cellular') return 'Dados móveis';
		return 'Conectado';
	});

	bandLabel = $derived.by(() => {
		if (!this.frequencyMhz) return null;
		if (this.frequencyMhz >= 4900) return '5 GHz';
		if (this.frequencyMhz >= 2400) return '2.4 GHz';
		return `${this.frequencyMhz} MHz`;
	});

	async refreshWifiDetails(requestPermission = false) {
		if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) return;
		if (this.connectionType !== 'wifi' || !this.connected) {
			this.ssid = null;
			this.ipAddress = null;
			this.frequencyMhz = null;
			this.linkSpeedMbps = null;
			return;
		}

		try {
			const perm = await CapacitorWifi.checkPermissions();
			if (perm.location !== 'granted' && requestPermission) {
				await CapacitorWifi.requestPermissions();
			}

			const info = await CapacitorWifi.getWifiInfo();
			const cleanSsid = info.ssid?.replace(/^"|"$/g, '').trim();
			this.ssid =
				cleanSsid && cleanSsid !== '<unknown ssid>' ? cleanSsid : null;
			this.ipAddress = info.ip && info.ip !== '0.0.0.0' ? info.ip : null;
			this.frequencyMhz = info.frequency ?? null;
			this.linkSpeedMbps = info.linkSpeed ?? null;
		} catch {
			// Fallback to IP only if SSID/location is unavailable
			try {
				const { ipAddress } = await CapacitorWifi.getIpAddress();
				this.ipAddress = ipAddress && ipAddress !== '0.0.0.0' ? ipAddress : null;
			} catch {
				// Ignore when native Wi-Fi details are restricted
			}
		}
	}

	async init() {
		if (this.initialized || typeof window === 'undefined') return;
		this.initialized = true;

		try {
			const status = await Network.getStatus();
			this.connected = status.connected;
			this.connectionType = status.connectionType as ConnectionKind;
			await this.refreshWifiDetails(true);

			Network.addListener('networkStatusChange', async (next) => {
				this.connected = next.connected;
				this.connectionType = next.connectionType as ConnectionKind;
				await this.refreshWifiDetails(false);
			});
		} catch {
			this.connected = navigator.onLine;
			this.connectionType = navigator.onLine ? 'unknown' : 'none';
			window.addEventListener('online', () => {
				this.connected = true;
				this.connectionType = 'unknown';
			});
			window.addEventListener('offline', () => {
				this.connected = false;
				this.connectionType = 'none';
			});
		}
	}
}

export const networkState = new NetworkState();
