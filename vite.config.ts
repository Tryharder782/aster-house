import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Windows formatters may briefly truncate a file before rewriting it.
  // Wait for the completed write so HMR never caches an empty scene module.
  server: { watch: { awaitWriteFinish: { stabilityThreshold: 150, pollInterval: 25 } } },
  test: { include: ['tests/**/*.test.ts'] },
});
