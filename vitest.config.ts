import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: false,
    environment: 'node',
    include: [
      'packages/*/src/**/*.test.ts',
      'apps/*/src/**/*.test.ts',
      'apps/*/src/**/*.test.tsx',
    ],
    coverage: {
      provider: 'v8',
      include: [
        'packages/shared/src/**/*.ts',
        'apps/api/src/db/**/*.ts',
        'apps/api/src/repositories/**/*.ts',
        'apps/web/src/managers/**/*.ts',
        'apps/web/src/stores/**/*.ts',
        'apps/web/src/interactions/**/*.ts',
        'apps/web/src/interactions/**/*.tsx',
      ],
      exclude: ['**/*.test.ts', '**/*.test.tsx', '**/index.ts'],
    },
  },
});
