export const ALTALINK_WHATSAPP_NUMBER = '5521990862337';
export const ALTALINK_PHONE_DISPLAY = '(21) 99086-2337';

export function buildWhatsAppUrl(message: string): string {
	const encoded = encodeURIComponent(message.trim());
	return `https://wa.me/${ALTALINK_WHATSAPP_NUMBER}?text=${encoded}`;
}

export function openWhatsApp(message: string): void {
	const url = buildWhatsAppUrl(message);
	window.open(url, '_blank', 'noopener,noreferrer');
}
