import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { AUTHORED_ASSET_DIRS } from './shared/authored/index.js';

export default defineConfig({
  plugins: [react(), {
    name: 'authored-template-fonts',
    configureServer(server) {
      for (const dir of AUTHORED_ASSET_DIRS) {
        server.middlewares.use(dir, (req, res, next) => {
          if (req.url.split('?')[0].endsWith('.woff2')) res.setHeader('Access-Control-Allow-Origin', '*');
          next();
        });
      }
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
