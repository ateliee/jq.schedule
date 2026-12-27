import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    coverage: {
      provider: 'v8',
      include: ['src/ts/**/*.ts'],
      reporter: ['text', 'json-summary', 'json']
    }
  }
});
