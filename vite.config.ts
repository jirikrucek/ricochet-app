import { defineConfig, loadEnv, type UserConfig } from 'vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import tailwindcss from '@tailwindcss/vite';
import { sentryVitePlugin } from '@sentry/vite-plugin';
import path from 'path';

import { cnTables } from './tools/vite/cnTables.ts';

// Vercel sets VERCEL_GIT_COMMIT_SHA to the deployed commit at build time.
const release = process.env.VERCEL_GIT_COMMIT_SHA ?? '';
// Set only in the Vercel project settings, so local and CI builds emit no
// source maps and upload nothing.
const uploadSourceMaps = Boolean(process.env.SENTRY_AUTH_TOKEN);

const config: UserConfig = {
  plugins: [
    tanstackRouter({ autoCodeSplitting: true }),
    tailwindcss(),
    cnTables(),
    // Reads SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT from the
    // environment (docs/guides/deployment-guide.md).
    sentryVitePlugin({
      disable: !uploadSourceMaps,
      telemetry: false,
      // Sentry.init sends the release (src/lib/sentry.ts), so the plugin only
      // names it for the upload.
      release: { name: release || undefined, inject: false },
      // Removes every source map from dist/, even when the upload fails, so a
      // deployment never serves one.
      sourcemaps: { delete: true },
      // A failed upload warns instead of failing the deploy.
      errorHandler: (error) => {
        console.warn(error);
      },
    }),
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
    'import.meta.env.VITE_SENTRY_RELEASE': JSON.stringify(release),
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  build: {
    // Hidden: no sourceMappingURL comment points at a map the deploy removes.
    sourcemap: uploadSourceMaps ? 'hidden' : false,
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
