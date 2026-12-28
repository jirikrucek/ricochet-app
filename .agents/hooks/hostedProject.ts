import path from 'node:path';

// The hosted-project check of the block-merge-and-discard hook
// (docs/guides/hooks-guide.md#keep-out-of-the-hosted-supabase-projects): a
// Supabase CLI command, or the backup or restore script, that reaches a hosted
// project.

// The Supabase CLI's global options that take the next word as their value.
const SUPABASE_VALUED = new Set([
  '--workdir',
  '--profile',
  '--network-id',
  '--log-level',
  '--output',
  '-o',
  '--output-format',
  '--dns-resolver',
  '--agent',
  '--stack',
  '--completions',
]);
// The package runners, and those that run a package after a subcommand
// (`npm exec`, `pnpm dlx`) or, for pnpm and yarn, a local bin without one.
const RUNNERS = new Set(['npx', 'bunx', 'npm', 'pnpm', 'yarn']);
const RUNNER_SUBCOMMANDS = new Set(['exec', 'x', 'dlx']);
// The runner options that take the next word as their value.
const RUNNER_VALUED = new Set(['-p', '--package', '-c', '--call', '-w', '--workspace']);
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost']);

/**
 * The Supabase CLI arguments of a command's words, from its name on, or
 * undefined when it doesn't run the CLI: `supabase …`, or a package runner
 * such as `npx supabase …`, `npm exec -- supabase …` or `pnpm supabase …`.
 */
export function supabaseArgs([name, ...args]: string[]): string[] | undefined {
  if (name === 'supabase') return args;
  if (!RUNNERS.has(name)) return undefined;
  let i = 0;
  if (name !== 'npx' && name !== 'bunx') {
    while (i < args.length && args[i].startsWith('-')) i++;
    if (RUNNER_SUBCOMMANDS.has(args[i] ?? '')) i++;
  }
  while (i < args.length && args[i].startsWith('-')) {
    if (args[i] === '--') {
      i++;
      break;
    }
    if (RUNNER_VALUED.has(args[i])) i++;
    i++;
  }
  // A package may carry a version, `supabase@3.6.0`, or be a path to the bin.
  const pkg = path.posix.basename(args[i] ?? '').replace(/@[^@]*$/, '');
  return pkg === 'supabase' ? args.slice(i + 1) : undefined;
}

/** Whether a `--remote=<value>` names a database URL on this machine. */
function isLocalUrl(value: string) {
  try {
    return LOCAL_HOSTS.has(new URL(value).hostname);
  } catch {
    return false;
  }
}

/**
 * The Supabase CLI action of these arguments that reaches a hosted project,
 * or undefined: `link`, `db push`, `--linked`, and `--remote` unless its
 * value is a local database URL, since a bare `--remote` targets the linked
 * project and `--remote=<ref|branch>` a hosted one.
 */
export function hostedSupabaseAction(args: string[]): string | undefined {
  const operands: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--remote' || arg === '--linked' || arg.startsWith('--linked=')) {
      return `\`supabase ${arg}\` targets the linked hosted project`;
    }
    if (arg.startsWith('--remote=') && !isLocalUrl(arg.slice('--remote='.length))) {
      return '`supabase --remote=<value>` targets a hosted project';
    }
    if (SUPABASE_VALUED.has(arg)) i++;
    else if (!arg.startsWith('-')) operands.push(arg);
  }
  if (operands[0] === 'link') return '`supabase link` links a hosted project';
  return operands[0] === 'db' && operands[1] === 'push' ? '`supabase db push` targets the linked hosted project' : undefined;
}

/**
 * What a command's words do when they start the backup or the restore script
 * (tools/supabase/takeBackup.ts and restoreBackup.ts) for anything but the
 * local stack, or undefined: `npm run supabase:backup -- preview`, the same
 * with another runner or `node --run`, or
 * `node tools/supabase/restoreBackup.ts preview <folder>`.
 */
export function databaseScriptAction([name, ...args]: string[]): string | undefined {
  const starts =
    name === 'node'
      ? /(^|=)supabase:(backup|restore)$|(^|\/)(takeBackup|restoreBackup)\.ts$/
      : RUNNERS.has(name) && /^supabase:(backup|restore)$/;
  if (!starts) return undefined;
  const script = args.findIndex((arg) => starts.test(arg));
  if (script === -1) return undefined;
  const [environment, ...rest] = args.slice(script + 1).filter((arg) => arg !== '--');
  if (/(supabase:restore|restoreBackup\.ts)$/.test(args[script])) {
    return environment === 'local'
      ? undefined
      : '`supabase:restore` restores a hosted project, unless its first argument is `local`';
  }
  return environment === 'local' && rest.length === 0
    ? undefined
    : '`supabase:backup` backs up a hosted project, unless its only argument is `local`';
}
