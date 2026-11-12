import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'development-websocket-csp',
    transformIndexHtml(html, context) {
      return context.server ? html.replace("connect-src 'self';", "connect-src 'self' ws://localhost:* ws://127.0.0.1:*;") : html;
    },
  }],
  server: { port: 5173, strictPort: true, watch: { ignored: ['**/android/**', '**/artifacts/**', '**/test-results/**', '**/playwright-report/**', '**/docs/**'] } },
  build: { sourcemap: false, target: 'chrome111' },
});
