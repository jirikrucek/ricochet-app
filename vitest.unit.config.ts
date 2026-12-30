import path from 'node:path';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import {
  defineConfig,
  type TestProjectInlineConfiguration,
} from 'vitest/config';

import { cnTables } from './tools/vite/cnTables.ts';

// Unit tests use mock data only and never reach Supabase
// (docs/standards/testing-standard.md). Component tests (.tsx) need a DOM.
export const unitProjects: TestProjectInlineConfiguration[] = [
  {
    extends: true,
    test: {
      name: 'unit',
      include: [
        'src/**/*.unit.test.ts',
        'tests/support/**/*.unit.test.ts',
        'checks/**/*.unit.test.ts',
        'tools/**/*.unit.test.ts',
        'evals/**/*.unit.test.ts',
        '.github/scripts/**/*.unit.test.ts',
        '.agents/hooks/**/*.unit.test.ts',
      ],
      environment: 'node',
    },
  },
  {
    extends: true,
    test: {
      name: 'unit-dom',
      include: ['src/**/*.unit.test.tsx'],
      environment: 'jsdom',
    },
  },
];

export const resolve = {
  alias: { '@': path.resolve(import.meta.dirname, './src') },
};

// Write the gitignored files the tests import, so a test of any component or of
// the app's router runs on a fresh checkout with no build first: the route tree
// src/routeTree.gen.ts, which src/router.tsx imports, and the tables `cn` needs
// (tools/vite/cnTables.ts). vite.config.ts uses both plugins too.
export const plugins = [
  tanstackRouter({ autoCodeSplitting: true }),
  cnTables(),
];

export const testEnv = { VITE_SENTRY_DSN: '' };

export default defineConfig({
  plugins,
  resolve,
  test: { env: testEnv, projects: unitProjects },
});
