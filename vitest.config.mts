import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: { alias: {
    '@': fileURLToPath(new URL('.', import.meta.url)),
    'server-only': fileURLToPath(new URL('./tests/empty.ts', import.meta.url)),
  } },
  // The database tests share one local database and its clock.
  test: { fileParallelism: false, testTimeout: 15000, hookTimeout: 30000 },
});
