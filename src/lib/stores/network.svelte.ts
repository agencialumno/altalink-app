import { Network } from '@capacitor/network';

export type ConnectionKind = 'wifi' | 'cellular' | 'none' | 'unknown';

class NetworkState {
	connected = $state(true);
	connectionType = $state<ConnectionKind>('wifi');
	initialized = $state(false);

	label = $derived.by(() => {
		if (!this.connected || this.connectionType === 'none') return 'Sem conexão';
		if (this.connectionType === 'wifi') return 'Wi-Fi';
		if (this.connectionType === 'cellular') return 'Dados móveis';
		return 'Conectado';
	});

	async init() {
		if (this.initialized || typeof window === 'undefined') return;
		this.initialized = true;

		try {
			const status = await Network.getStatus();
			this.connected = status.connected;
			this.connectionType = status.connectionType as ConnectionKind;

			Network.addListener('networkStatusChange', (next) => {
				this.connected = next.connected;
				this.connectionType = next.connectionType as ConnectionKind;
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
