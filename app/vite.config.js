import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { SIGNAL_BLOOM_ASSET_DIR } from './shared/authored/signalBloom.js';

export default defineConfig({
  plugins: [react(), {
    name: 'authored-template-fonts',
    configureServer(server) {
      server.middlewares.use(SIGNAL_BLOOM_ASSET_DIR, (req, res, next) => {
        if (req.url.split('?')[0].endsWith('.woff2')) res.setHeader('Access-Control-Allow-Origin', '*');
        next();
      });
    },
  }],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': { target: 'http://127.0.0.1:4310', changeOrigin: false },
    },
  },
  build: { outDir: 'dist', sourcemap: false },
});
