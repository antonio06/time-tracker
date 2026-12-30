/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  // The app asks its own origin for /api, and Vite passes it on to the mock, so the session cookie needs no
  // CORS. `vite preview` uses the same proxy. The end-to-end tests point it to their own mock
  server: { proxy: { '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:3001' } },
  test: { globals: true },
})
