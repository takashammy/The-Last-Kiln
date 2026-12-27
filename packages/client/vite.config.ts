import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'asset-dev-cache',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (
            req.url &&
            req.url.startsWith('/src/assets/') &&
            (req.url.includes('.png') || req.url.includes('.webp') || req.url.includes('.jpg'))
          ) {
            const origSetHeader = res.setHeader.bind(res);
            res.setHeader = ((name: string, value: number | string | readonly string[]) => {
              if (name.toLowerCase() === 'cache-control') {
                return origSetHeader(name, 'public, max-age=31536000, immutable');
              }
              return origSetHeader(name, value);
            }) as typeof res.setHeader;
            origSetHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
          next();
        });
      },
    },
  ],
  server: {
    port: 5173,
    host: true,
    fs: {
      allow: ['../..'],
    },
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/zustand')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/zod')) {
            return 'vendor-zod';
          }
          if (
            id.includes('/packages/sim/src/data/dispatches') ||
            id.includes('/packages/sim/dist/data/dispatches')
          ) {
            return 'sim-narrative';
          }
          return undefined;
        },
      },
    },
  },
});
