// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';

// https://astro.build/config
export default defineConfig({
  output: 'static',
  integrations: [preact()],
  vite: {
    build: {
      // Keep the big catalogue chunk discoverable/cacheable
      chunkSizeWarningLimit: 1500,
    },
  },
});
