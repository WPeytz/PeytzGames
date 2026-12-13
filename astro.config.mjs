import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://peytzgames.com',
  integrations: [tailwind({ applyBaseStyles: false }), sitemap()],
  vite: {
    server: {
      proxy: {
        '/api/lastnamelegacy': {
          target: 'https://lastnamelegacy.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/lastnamelegacy/, '/api'),
        },
      },
    },
  },
});
