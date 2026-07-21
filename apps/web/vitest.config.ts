import { defineConfig } from 'vitest/config'
import viteReact from '@vitejs/plugin-react'

// Deliberately not the app's vite.config.ts: the Cloudflare and TanStack Start
// plugins build a Worker, which is the wrong target for component tests.
export default defineConfig({
  plugins: [viteReact()],
  resolve: {
    alias: { '#': new URL('./src/', import.meta.url).pathname },
  },
  test: {
    environment: 'jsdom',
    globals: true,
  },
})
