import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: [],
    include: ['packages/**/test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reportsDirectory: './coverage',
      reporter: ['text', 'html'],
      include: ['packages/core/src/**/*.{ts,tsx}'],
      exclude: ['**/__tests__/**', '**/*.test.ts']
    }
  }
});
