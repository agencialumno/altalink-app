import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
	appId: 'br.com.altalinkinternet.app',
	appName: 'Altalink',
	webDir: 'build',
	backgroundColor: '#060a18',
	android: {
		backgroundColor: '#060a18',
		allowMixedContent: true
	},
	ios: {
		backgroundColor: '#060a18',
		contentInset: 'automatic'
	},
	plugins: {
		StatusBar: {
			style: 'DARK',
			backgroundColor: '#060a18'
		},
		SplashScreen: {
			launchShowDuration: 1800,
			launchAutoHide: true,
			launchFadeOutDuration: 350,
			backgroundColor: '#060a18',
			androidScaleType: 'CENTER_CROP',
			showSpinner: false,
			splashFullScreen: true,
			splashImmersive: true
		}
	}
};

export default config;
