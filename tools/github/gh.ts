import { execFileSync } from 'node:child_process';

// Written out, because a session's git remote may not name the repository the
// way `gh api {owner}/{repo}` needs (docs/guides/issue-tracker-guide.md#commands).
export const REPO = 'jirikrucek/ricochet-app';

// One `gh api` REST call: GraphQL, which `gh issue` and `gh pr` use, fails in a
// cloud session. A `--paginate` call prints one JSON document per page, or one
// per line with a `--jq` that emits objects, so every output is read as JSON
// lines.
export function ghApi(args: string[], input?: string): string {
  return execFileSync('gh', ['api', ...args], { encoding: 'utf8', input });
}

export function ghJsonLines<T>(args: string[]): T[] {
  return ghApi(args)
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as T);
}
