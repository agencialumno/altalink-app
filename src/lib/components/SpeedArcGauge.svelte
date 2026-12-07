<script lang="ts">
	import type { SpeedPhase } from '#lib/services/speedtest.ts';

	interface Props {
		valueMbps: number;
		maxMbps?: number;
		phase: SpeedPhase;
		statusLabel: string;
		statusOk?: boolean;
	}

	let {
		valueMbps,
		maxMbps = 1000,
		phase,
		statusLabel,
		statusOk = true
	}: Props = $props();

	const TOTAL_TICKS = 58;
	const START_ANGLE = -205;
	const END_ANGLE = 25;
	const ANGLE_SPAN = END_ANGLE - START_ANGLE;

	const ratio = $derived(Math.min(1, Math.max(0, valueMbps / maxMbps)));
	const activeTicks = $derived(Math.round(ratio * TOTAL_TICKS));

	const ticks = Array.from({ length: TOTAL_TICKS }, (_, idx) => {
		const t = idx / (TOTAL_TICKS - 1);
		const deg = START_ANGLE + t * ANGLE_SPAN;
		const rad = (deg * Math.PI) / 180;
		const rInner = 86;
		const rOuter = 98;
		const cx = 120;
		const cy = 114;
		return {
			idx,
			x1: cx + rInner * Math.cos(rad),
			y1: cy + rInner * Math.sin(rad),
			x2: cx + rOuter * Math.cos(rad),
			y2: cy + rOuter * Math.sin(rad)
		};
	});

	const formattedValue = $derived.by(() => {
		if (valueMbps >= 100) return Math.round(valueMbps).toString();
		if (valueMbps > 0) return valueMbps.toFixed(1);
		return '0';
	});
</script>

<div class="gauge-wrap">
	<svg viewBox="0 0 240 162" class="gauge-svg" aria-hidden="true">
		{#each ticks as tick (tick.idx)}
			{@const isActive = tick.idx < activeTicks}
			<line
				x1={tick.x1}
				y1={tick.y1}
				x2={tick.x2}
				y2={tick.y2}
				class="tick"
				class:tick-active={isActive}
				class:tick-pulse={phase === 'download' || phase === 'upload'}
			/>
		{/each}
	</svg>

	<div class="gauge-center">
		<div class="gauge-value tabular">{formattedValue}</div>
		<div class="gauge-unit">Mbps</div>
		<div class="gauge-status">
			<span>{statusLabel}</span>
			<span class="dot" class:dot-warn={!statusOk}></span>
		</div>
	</div>
</div>

<style>
	.gauge-wrap {
		position: relative;
		width: 100%;
		max-width: 280px;
		margin: 0 auto;
	}

	.gauge-svg {
		width: 100%;
		height: auto;
		display: block;
	}

	.tick {
		stroke: rgba(148, 163, 184, 0.24);
		stroke-width: 2.2;
		stroke-linecap: round;
		transition: stroke 0.12s ease;
	}

	.tick-active {
		stroke: var(--gold-300);
		filter: drop-shadow(0 0 4px rgba(243, 198, 119, 0.45));
	}

	.gauge-center {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding-top: 26px;
		pointer-events: none;
	}

	.gauge-value {
		font-size: 3.35rem;
		font-weight: 800;
		letter-spacing: -0.04em;
		line-height: 1;
		color: var(--text-primary);
	}

	.gauge-unit {
		margin-top: 4px;
		font-size: 0.78rem;
		font-weight: 700;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--gold-300);
	}

	.gauge-status {
		margin-top: 10px;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 0.82rem;
		color: var(--text-secondary);
	}

	.dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--status-ok);
		box-shadow: 0 0 7px rgba(34, 197, 94, 0.75);
	}

	.dot-warn {
		background: var(--gold-300);
		box-shadow: 0 0 7px rgba(243, 198, 119, 0.75);
	}
</style>
