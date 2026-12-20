import { cn } from 'cn/vite';

// The plugin that compiles the tables behind `cn` (src/ui/cn.ts) at build time,
// so the browser gets the compiled tables and not the package's config compiler
// (#482). It writes the gitignored src/ui/cnTables.gen.ts when Vite or Vitest
// starts, and again when a source file uses a class group the tables dropped.
// vite.config.ts and the Vitest configs both use it, so a unit test of `cn` runs
// against the same tables as the app.
export function cnTables() {
  return cn({
    // Only app code names the classes the app uses. The tables keep the class
    // groups these files use. A class name built at runtime, such as
    // `"p-" + size`, is invisible to the scan: write it in full instead.
    content: ['src/**/*.{ts,tsx}'],
    out: 'src/ui/cnTables.gen.ts',
    // The theme names and the typography group, which no stylesheet declares.
    config: 'src/ui/cnConfig.ts',
    // The theme names come from the config, listed once (cnConfig.ts) and
    // checked against globals.css by cn.unit.test.ts.
    css: false,
  });
}
