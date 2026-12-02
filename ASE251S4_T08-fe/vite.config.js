import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
const JAVA_BACKEND = process.env.VITE_DEV_JAVA_BACKEND || 'http://localhost:8081';
const ANALYTICS_BACKEND = process.env.VITE_DEV_ANALYTICS_BACKEND || 'http://localhost:8000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      // Analítica: FastAPI (/) se monta bajo /api/v1/analytics
      '/api/v1/analytics': {
        target: ANALYTICS_BACKEND,
        changeOrigin: true
      },
      // API transaccional: Spring WebFlux
      '/v1/api': {
        target: JAVA_BACKEND,
        changeOrigin: true
      },
      '/api': {
        target: JAVA_BACKEND,
        changeOrigin: true
      }
    }
  }
})
