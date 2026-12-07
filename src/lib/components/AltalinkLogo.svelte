<script lang="ts">
	interface Props {
		variant?: 'full' | 'symbol';
		height?: number;
	}

	let { variant = 'full', height = 46 }: Props = $props();
</script>

<img
	src={variant === 'symbol' ? '/simbolo.png' : '/semfundo_2.png'}
	alt="Altalink Internet"
	class="altalink-logo"
	style:height={`${height}px`}
/>

<style>
	.altalink-logo {
		display: block;
		width: auto;
		object-fit: contain;
	}
</style>
