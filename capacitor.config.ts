import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'dev.genshinchat.personal',
  appName: 'Genshin Chat',
  webDir: 'dist',
  loggingBehavior: 'none',
  server: { androidScheme: 'https', errorPath: 'unsupported.html' },
  android: { allowMixedContent: false, webContentsDebuggingEnabled: false, minWebViewVersion: 111 },
};
export default config;
