import type { APIContext } from 'astro';

// Built to /robots.txt, pointing crawlers at the sitemap from @astrojs/sitemap.
export function GET({ site }: APIContext) {
  const sitemap = new URL('sitemap-index.xml', site);
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap.href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
