import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Convex functions run on a V8 isolate, not Node — edge-runtime is the
    // closest match, and convex-test requires it.
    environment: 'edge-runtime',
    server: { deps: { inline: ['convex-test'] } },
  },
})
