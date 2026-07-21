import { defineConfig } from 'vitest/config'

// Pure locale logic and i18next instances — no DOM. The React bindings are
// exercised from apps/web, which already runs jsdom.
export default defineConfig({
  test: { environment: 'node' },
})
