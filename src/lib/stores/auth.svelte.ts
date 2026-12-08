import type { MkAuthSession } from '#lib/services/mkauth.ts';

const SESSION_KEY = 'altalink_mkauth_session_v1';

class AuthStore {
	session = $state<MkAuthSession | null>(null);
	loaded = $state(false);

	isLoggedIn = $derived(this.session !== null);
	nextOpenInvoice = $derived(
		this.session?.invoices.find((inv) => inv.status !== 'pago') ?? null
	);

	load() {
		if (this.loaded || typeof window === 'undefined') return;
		this.loaded = true;
		try {
			const raw = localStorage.getItem(SESSION_KEY);
			if (raw) {
				this.session = JSON.parse(raw) as MkAuthSession;
			}
		} catch {
			this.session = null;
		}
	}

	setSession(next: MkAuthSession) {
		this.session = next;
		try {
			localStorage.setItem(SESSION_KEY, JSON.stringify(next));
		} catch {
			// Ignore storage quota errors
		}
	}

	logout() {
		this.session = null;
		try {
			localStorage.removeItem(SESSION_KEY);
		} catch {
			// Ignore
		}
	}
}

export const authStore = new AuthStore();
