import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// One project root: Vite reads the client from /client, writes the production
// build to /dist, and Express serves that same /dist in `npm start`.
const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.join(rootDir, 'client'),
  envDir: rootDir, // a single .env at the project root
  plugins: [react()],
  server: {
    port: 5173,
    host: true, // allows testing from a phone on the same Wi-Fi
    // In development the API runs separately on 5000; in production the
    // browser calls the same origin and Express handles /api.
    proxy: {
      '/api': { target: 'http://localhost:5000', changeOrigin: true },
    },
  },
  build: {
    outDir: path.join(rootDir, 'dist'),
    emptyOutDir: true,
  },
});
