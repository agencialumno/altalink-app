export interface SpeedTestRecord {
	id: string;
	timestamp: number;
	downloadMbps: number;
	uploadMbps: number;
	pingMs: number;
	jitterMs: number;
	connectionType: string;
}

const STORAGE_KEY = 'altalink_speed_history_v1';
const MAX_RECORDS = 5;

class SpeedHistoryStore {
	records = $state<SpeedTestRecord[]>([]);
	loaded = $state(false);

	latest = $derived(this.records[0] ?? null);

	load() {
		if (this.loaded || typeof window === 'undefined') return;
		this.loaded = true;
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const parsed = JSON.parse(raw);
				if (Array.isArray(parsed)) {
					this.records = parsed.slice(0, MAX_RECORDS);
				}
			}
		} catch {
			this.records = [];
		}
	}

	add(record: Omit<SpeedTestRecord, 'id' | 'timestamp'>) {
		this.load();
		const entry: SpeedTestRecord = {
			...record,
			id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			timestamp: Date.now()
		};
		this.records = [entry, ...this.records].slice(0, MAX_RECORDS);
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records));
		} catch {
			// Ignore storage quota errors
		}
		return entry;
	}
}

export const speedHistory = new SpeedHistoryStore();
