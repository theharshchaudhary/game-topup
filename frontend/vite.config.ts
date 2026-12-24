import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode, command }) => {
  const backend = loadEnv(mode, process.cwd(), '').BACKEND_URL || 'http://127.0.0.1:8000';
  return {
    plugins: [react()],
    // Laravel serves the built app from backend/public/spa.
    base: command === 'build' ? '/spa/' : '/',
    build: { outDir: '../backend/public/spa', emptyOutDir: true },
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      proxy: Object.fromEntries(['/api', '/uploads', '/sitemap.xml', '/robots.txt'].map((path) => [path, backend])),
    },
  };
});
