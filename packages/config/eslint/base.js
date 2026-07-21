//  @ts-check

import { tanstackConfig } from '@tanstack/eslint-config'

/** Shared flat config every workspace package extends. */
export const baseConfig = [
  ...tanstackConfig,
  {
    rules: {
      'import/no-cycle': 'off',
      'import/order': 'off',
      'sort-imports': 'off',
      '@typescript-eslint/array-type': 'off',
      '@typescript-eslint/require-await': 'off',
      'pnpm/json-enforce-catalog': 'off',
    },
  },
  {
    ignores: [
      '**/dist/**',
      '**/.output/**',
      '**/.tanstack/**',
      '**/.wrangler/**',
      // generated: route tree, Convex bindings, wrangler Env types
      '**/routeTree.gen.ts',
      '**/convex/_generated/**',
      '**/worker-configuration.d.ts',
      '**/eslint.config.js',
      '**/prettier.config.js',
    ],
  },
]

export default baseConfig
