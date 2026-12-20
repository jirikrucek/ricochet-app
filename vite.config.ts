import { defineConfig, loadEnv, type UserConfig } from 'vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

import { cnTables } from './tools/vite/cnTables.ts';

const config: UserConfig = {
  plugins: [
    tanstackRouter({ autoCodeSplitting: true }),
    tailwindcss(),
    cnTables(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  define: {
    // Vercel sets VERCEL_ENV to production, preview or development at build time.
    'import.meta.env.VITE_VERCEL_ENV': JSON.stringify(
      process.env.VERCEL_ENV ?? '',
    ),
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  build: {
    rollupOptions: {
      // 'use client' directives in deps (e.g. @base-ui) only matter for RSC; this is a CSR SPA.
      onwarn(warning, defaultHandler) {
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE') {
          return;
        }
        defaultHandler(warning);
      },
      output: {
        // Named chunks only for libraries every page loads, so they stay
        // cached across deploys. Any other dependency is left to the bundler,
        // which ships it with the route chunk that uses it, so a page never
        // downloads a library only another route needs.
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            return;
          }
          // Whole package names: includes('react') would also catch
          // react-hook-form, lucide-react and other route-only libraries.
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) {
            return 'react';
          }
          if (id.includes('@sentry')) {
            return 'sentry';
          }
          if (id.includes('@tanstack')) {
            return 'tanstack';
          }
          if (id.includes('i18next')) {
            return 'i18n';
          }
          if (id.includes('@base-ui') || id.includes('lucide-react')) {
            return 'ui';
          }
          return;
        },
      },
    },
  },
};

// The headers Vercel serves, so the E2E suite runs under the production
// Content Security Policy (tools/vite/previewHeaders.ts). Loaded only for
// `vite preview`, so a build never depends on them.
async function vercelHeaders(mode: string) {
  const { previewHeaders, readVercelConfig } =
    await import('./tools/vite/previewHeaders');
  return previewHeaders(
    readVercelConfig(),
    loadEnv(mode, import.meta.dirname, 'VITE_').VITE_SUPABASE_URL,
  );
}

export default defineConfig(async ({ mode, isPreview }) => ({
  ...config,
  preview: isPreview ? { headers: await vercelHeaders(mode) } : undefined,
}));
