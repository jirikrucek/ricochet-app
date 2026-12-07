import { defineConfig } from 'vitest/config';

import { integrationProject } from './vitest.integration.config.ts';
import { resolve, testEnv, unitProjects } from './vitest.unit.config.ts';

export default defineConfig({
  resolve,
  test: { env: testEnv, projects: [...unitProjects, integrationProject()] },
});
