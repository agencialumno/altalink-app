export interface PlanItem {
	id: string;
	name: string;
	speed: string;
	price: string;
	channels?: string;
	highlights: string[];
	wifi6?: boolean;
	featured?: boolean;
}

export interface GigaCombo {
	id: string;
	name: string;
	channels: string;
	highlights: string[];
	price: string;
}

export const MAIN_PLANS: PlanItem[] = [
	{
		id: 'pulse-600',
		name: 'PULSE',
		speed: '600 MEGA',
		price: 'R$ 79,90',
		channels: 'TV · 23 canais',
		highlights: ['CNN Brasil', 'Warner', 'Sony One', 'Universal']
	},
	{
		id: 'turbo-800',
		name: 'TURBO',
		speed: '800 MEGA',
		price: 'R$ 99,90',
		channels: 'TV · 29 canais',
		highlights: ['Telecine', 'Itaú Cultural Play', 'Canal do Artesanato', 'Dance']
	}
];

export const HIGH_SPEED_BASE = {
	id: 'high-speed-1g',
	name: 'HIGH SPEED',
	speed: '1 GIGA',
	price: 'R$ 129,90',
	subtitle: 'Só Internet · Modem Wi-Fi 6 incluso'
};

export const GIGA_COMBOS: GigaCombo[] = [
	{
		id: 'power-play',
		name: 'Power Play',
		channels: '68 canais',
		highlights: ['Sportv', 'ESPN', 'Megapix', 'Off'],
		price: 'R$ 139,90'
	},
	{
		id: 'power-esporte',
		name: 'Power Esporte Clube',
		channels: '71 canais',
		highlights: ['Premiere', 'GNT', 'Sportv'],
		price: 'R$ 169,90'
	},
	{
		id: 'power-elite',
		name: 'Power Elite',
		channels: '99 canais',
		highlights: ['Premiere', 'Sportv', 'Combate', 'Animal Planet', 'Discovery'],
		price: 'R$ 199,90'
	}
];
