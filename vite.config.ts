import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
    // Necesario para que el hot-reload funcione dentro de un contenedor Docker.
    watch: { usePolling: true },
    // Proxy para que el acceso por Wi-Fi/LAN desde el celular hable siempre con el mismo origen
    // (evita localhost:3000, CORS y problemas de cookies).
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_TARGET ?? 'http://host.docker.internal:3000',
        changeOrigin: true,
      },
      '/uploads': {
        target: process.env.VITE_PROXY_TARGET ?? 'http://host.docker.internal:3000',
        changeOrigin: true,
      },
    },
  },
});
