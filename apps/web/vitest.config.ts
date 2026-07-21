import { defineConfig } from 'vitest/config'
import viteReact from '@vitejs/plugin-react'

// Deliberately not the app's vite.config.ts: the Cloudflare and TanStack Start
// plugins build a Worker, which is the wrong target for component tests.
//
// No `resolve.alias` for `#`: an alias is a blunt string-prefix rewrite applied
// to every file Vite touches, so it would also capture `#/...` inside
// packages/ui and resolve those against apps/web. `#` is a Node subpath import,
// and each package declares its own map in package.json `imports` — letting Vite
// resolve it natively is what keeps the two packages' `#` separate.
export default defineConfig({
  plugins: [viteReact()],
  test: {
    environment: 'jsdom',
    globals: true,
    // Fills in the browser APIs jsdom leaves out; see the file for which and why.
    setupFiles: ['./src/test-setup.ts'],
  },
})
