import { defineConfig } from 'vitest/config';

import { integrationProject } from './vitest.integration.config.ts';
import {
  plugins,
  resolve,
  testEnv,
  unitProjects,
} from './vitest.unit.config.ts';

export default defineConfig({
  plugins,
  resolve,
  test: { env: testEnv, projects: [...unitProjects, integrationProject()] },
});
