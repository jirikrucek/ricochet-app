import path from 'node:path';

import { supabaseArgs } from './hostedProject.ts';
import type { SimpleCommand } from './shellCommands.ts';
import { patchFiles } from './testEdit.ts';

// The data-folder check of the block-merge-and-discard hook
// (docs/guides/hooks-guide.md#keep-to-the-supabase-data-folders-agents-may-use):
// a command that names a path in supabase/data/production/, or that changes
// the backups of Preview, and a Codex patch to a file in either. It goes by the
// path alone, so it holds in every checkout, and ignores case, as the file
// system of a Mac does.

const PRODUCTION = /(^|\/)supabase\/data\/production(\/|$)/i;
const PREVIEW_BACKUPS = /(^|\/)supabase\/data\/preview\/backups(\/|$)/i;
// A folder that holds one of the two, or everything in it.
const AROUND = /(^|\/)supabase\/data(\/preview)?(\/\*+)?$/i;

// The commands that change each path they name, and those that change only
// their destination.
const WRITE_EVERY_PATH = new Set([
  'rm',
  'rmdir',
  'unlink',
  'shred',
  'mv',
  'touch',
  'mkdir',
  'truncate',
  'tee',
  'chmod',
  'chown',
  'chgrp',
]);
const WRITE_DESTINATION = new Set(['cp', 'install', 'ln', 'rsync']);
// `-i` of sed and perl, alone or after options that take no value.
const IN_PLACE = /^(--in-place|-[nErszupla0w]*i)/;

/**
 * Whether a word names a path the pattern matches, resolved from `dir`. It
 * reads the word whole, the value glued to a short option (`-f<path>`), the
 * value after its first `=`, also past an `@` or `<` (`--file=<path>`,
 * `-F body=@<path>`), and what follows its first `@` (`-d@<path>`).
 */
function names(word: string, dir: string, pattern: RegExp) {
  const value = word.slice(word.indexOf('=') + 1).replace(/^[@<]/, '');
  const glued = /^-[A-Za-z]./.test(word) ? word.slice(2) : word;
  const file = word.slice(word.indexOf('@') + 1);
  return [word, glued, value, file].some((candidate) =>
    pattern.test(path.posix.resolve(dir, candidate)),
  );
}

/** The words that name where cp, install, ln or rsync writes. */
function destination(name: string, args: string[]) {
  // Every word after `--` is an operand, also one that starts with `-`.
  const end = args.includes('--') ? args.indexOf('--') : args.length;
  const options = args.slice(0, end);
  // `-t` is another option in rsync, which has no `--target-directory`.
  if (name !== 'rsync') {
    for (const [i, arg] of options.entries()) {
      if (arg.startsWith('--t')) return args.slice(i, i + 2);
      // `-t` can end a cluster (`-ft <dir>`) and have the folder glued to it.
      // The letters left out take a value themselves, as in `-oroot`.
      const folder = /^-[^-gmoSt]*t(.*)$/.exec(arg)?.[1];
      if (folder !== undefined) return folder ? [folder] : args.slice(i + 1, i + 2);
    }
  }
  return [
    ...options.filter((arg) => !arg.startsWith('-')),
    ...args.slice(end + 1),
  ].slice(-1);
}

/** The words of a command that name what it writes, as far as the hook knows. */
function writtenWords(words: string[]): string[] {
  const [name, ...args] = words;
  if (WRITE_EVERY_PATH.has(name)) return args;
  if (WRITE_DESTINATION.has(name)) return destination(name, args);
  if (name === 'sed' || name === 'perl') {
    return args.some((arg) => IN_PLACE.test(arg)) ? args : [];
  }
  if (name === 'dd') return args.filter((arg) => arg.startsWith('of='));
  if (name === 'find') return args.includes('-delete') ? args : [];
  return supabaseArgs(words)?.includes('dump') ? args : [];
}

const inProduction = (name: string) =>
  `\`${name}\` is in \`supabase/data/production/\`, which agents have no access to`;
const changesBackups = (name: string) =>
  `it changes \`${name}\` in \`supabase/data/preview/backups/\`, which agents may only read`;

/**
 * What a command does in the Supabase data folders that agents may not, or
 * undefined. `words` are the command's words from its name on, and `dir` is
 * the folder it runs in.
 */
export function dataFolderAction(
  command: SimpleCommand,
  words: string[],
  dir: string,
): string | undefined {
  const files = command.files ?? [];
  const production = [...command.words, ...files.map((file) => file.path)].find(
    (word) => names(word, dir, PRODUCTION),
  );
  if (production !== undefined) return inProduction(production);
  const written = writtenWords(words);
  const backups = [
    ...written,
    ...files.filter((file) => file.write).map((file) => file.path),
  ].find((word) => names(word, dir, PREVIEW_BACKUPS));
  if (backups !== undefined) return changesBackups(backups);
  const removed = ['rm', 'mv', 'find'].includes(words[0])
    ? written.find((word) => names(word, dir, AROUND))
    : undefined;
  return (
    removed &&
    `it removes or moves \`${removed}\`, which holds backups that agents may not change`
  );
}

/**
 * What a Codex apply_patch patch does in the Supabase data folders that
 * agents may not, or undefined. `dir` is the folder its paths start from.
 */
export function patchDataFolderAction(patch: string, dir: string): string | undefined {
  for (const file of patchFiles(patch)) {
    if (names(file.path, dir, PRODUCTION)) return inProduction(file.path);
    if (names(file.path, dir, PREVIEW_BACKUPS)) return changesBackups(file.path);
  }
  return undefined;
}
