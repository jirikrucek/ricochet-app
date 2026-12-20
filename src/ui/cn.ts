import { createCn } from 'cn/engine';

import tables from './cnTables.gen';

// The tables are generated and gitignored: see tools/vite/cnTables.ts (#482).
export const cn = createCn(tables);
