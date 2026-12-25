import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'serve-mediapipe-wasm',
      configureServer(server) {
        const wasmRoot = path.resolve(import.meta.dirname, 'node_modules/@mediapipe/tasks-vision/wasm');
        server.middlewares.use('/mediapipe/wasm', (req, res, next) => {
          const clean = (req.url || '/').split('?')[0].replace(/^\/+/, '');
          const resolved = path.resolve(wasmRoot, clean);
          if (!resolved.startsWith(wasmRoot + path.sep) || !fs.existsSync(resolved)) {
            return next();
          }
          const ext = path.extname(resolved).toLowerCase();
          res.setHeader(
            'Content-Type',
            ext === '.wasm'
              ? 'application/wasm'
              : ext === '.js' || ext === '.mjs'
                ? 'application/javascript; charset=utf-8'
                : 'application/octet-stream'
          );
          fs.createReadStream(resolved).pipe(res);
        });
      },
    },
  ],
  resolve: {
    alias: {
      '@shared': path.resolve(import.meta.dirname, 'shared'),
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
