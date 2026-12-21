import { execFileSync } from 'node:child_process';

// The ref a check compares the branch with: BASE_REF (default main),
// preferring origin/<name> when it exists, since a local main can be stale.
// CI sets BASE_REF to the pull request's base branch.
export function resolveBaseRef(
  cwd: string,
  baseName = process.env.BASE_REF || 'main',
): string {
  const remote = `origin/${baseName}`;
  try {
    execFileSync(
      'git',
      ['rev-parse', '--verify', '--quiet', '--end-of-options', remote],
      { cwd, stdio: 'ignore' },
    );
    return remote;
  } catch {
    return baseName;
  }
}
