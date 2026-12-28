import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

// Canonical URLs, Open Graph, the sitemap and robots.txt all derive from `site`.
export default defineConfig({
  site: 'https://portfolio-website.jonathantsen.workers.dev',
  output: 'static',
  integrations: [sitemap({ filter: (page) => !/\/(404|757)\b/.test(page) })],
  // Never inline scripts or assets into the HTML, so the CSP in public/_headers can stay at
  // script-src 'self' with no hashes or 'unsafe-inline'.
  vite: { build: { assetsInlineLimit: 0 } },
});
