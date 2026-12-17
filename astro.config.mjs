import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://jichangzixun.blog',
  output: 'static',
  compressHTML: true,
  build: {
    format: 'directory',
  },
  integrations: [
    sitemap({
      lastmod: new Date('2026-12-17T21:00:00+08:00'),
      filter: (page) => !page.includes('/404'),
    }),
  ],
});
