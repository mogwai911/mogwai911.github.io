// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://mogwai911.github.io',
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (page) => {
    const path = new URL(page).pathname;
    return !path.startsWith('/en/') && !/^\/(?:zh\/)?terrain\/$/.test(path);
  } })],
});
