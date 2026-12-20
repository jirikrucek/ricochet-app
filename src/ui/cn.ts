import { createCn } from 'cn/engine';

import tables from './cnTables.gen';

// `cn` merges Tailwind classes with tables the build compiles from the class
// names in src/ and the config in cnConfig.ts (tools/vite/cnTables.ts), instead
// of shipping the package's config compiler to every visitor (#482). The tables
// file is generated and gitignored, like src/routeTree.gen.ts.
export const cn = createCn(tables);
