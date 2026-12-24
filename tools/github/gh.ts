import { execFileSync } from 'node:child_process';

// Written out, because a session's git remote may not name the repository the
// way `gh api {owner}/{repo}` needs (docs/guides/issue-tracker-guide.md#commands).
export const REPO = 'jirikrucek/ricochet-app';

// One `gh api` REST call: GraphQL, which `gh issue` and `gh pr` use, fails in a
// cloud session. A `--paginate` call prints one JSON document per page, or one
// per line with a `--jq` that emits objects, so every output is read as JSON
// lines.
// `quiet` drops what a successful call writes to stderr; a failed call's error
// message still holds it.
export function ghApi(args: string[], input?: string, quiet = false): string {
  return execFileSync('gh', ['api', ...args], {
    encoding: 'utf8',
    input,
    stdio: quiet ? 'pipe' : undefined,
  });
}

export function ghJsonLines<T>(args: string[]): T[] {
  return ghApi(args)
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as T);
}

// Runs a script's body and, when it throws, prints the message alone and exits
// 1, so a wrong step number or a failed `gh` call reads as one line, not a stack.
export function runCli(body: () => void): void {
  try {
    body();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
