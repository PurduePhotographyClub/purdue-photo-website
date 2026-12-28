import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://purduephotoclub.org',
  adapter: cloudflare({
    remoteBindings: process.env.NODE_ENV === 'development' && process.env.CI !== 'true',
  }),
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        '@': '/src',
      },
    },
    assetsInclude: ['**/*.svg', '**/*.csv'],
  },
});
