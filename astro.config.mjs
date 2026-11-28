import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

// The deployment workflow passes the Pages origin and base path through
// SITE_ORIGIN and BASE_PATH, so the same source builds for a project site
// (https://rezalabs.github.io/Keeparium/) and for a custom domain without an
// edit. A local build serves from the root of rezalabs.github.io. The service
// worker generator reads the same BASE_PATH.
const SITE = process.env.SITE_ORIGIN || 'https://rezalabs.github.io';
const BASE = process.env.BASE_PATH || undefined;

export default defineConfig({
  site: SITE,
  base: BASE,
  compressHTML: true,
  integrations: [svelte()],
  build: {
    inlineStylesheets: 'auto',
  },
});
