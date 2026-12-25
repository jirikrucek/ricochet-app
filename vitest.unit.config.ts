import path from 'node:path';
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

// Writes the gitignored tables `cn` needs, so a test of any component runs on a
// fresh checkout with no build first (tools/vite/cnTables.ts).
export const plugins = [cnTables()];

export const testEnv = { VITE_SENTRY_DSN: '' };

export default defineConfig({
  plugins,
  resolve,
  test: { env: testEnv, projects: unitProjects },
});
