/**
 * Camada de integração com o CRM da Altalink.
 *
 * Ainda sem credenciais/API do CRM: os métodos abaixo retornam
 * estado desconectado para que a UI direcione o assinante ao WhatsApp.
 * Quando o acesso ao CRM for liberado, basta implementar os endpoints aqui.
 */

export interface CrmSubscriberSummary {
	connected: boolean;
	customerName?: string;
	planName?: string;
	contractStatus?: 'ativo' | 'suspenso' | 'pendente';
	openInvoicesCount?: number;
}

export const CRM_INTEGRATION_READY = false;

export async function getSubscriberSummary(): Promise<CrmSubscriberSummary> {
	return {
		connected: false
	};
}
