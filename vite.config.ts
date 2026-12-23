import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: true,
    target: 'esnext'
  },
  server: {
    port: 3000,
    open: false
  },
  test: {
    // Vitest 4 no longer skips dist, where the build leaves compiled copies of the tests
    include: ['test/**/*.test.ts']
  }
});
