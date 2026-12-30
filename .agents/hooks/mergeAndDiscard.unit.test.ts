import { describe, expect, it } from 'vitest';

import { blockedAction, type Host, hookOutput } from './mergeAndDiscard.ts';

const CWD = '/repo';

// A file system with the repo's src/a.ts and docs/ folder, and two GraphQL
// query files.
const FILES: Record<string, string> = {
  '/repo/merge.graphql':
    'mutation { mergePullRequest(input: {pullRequestId: "x"}) { clientMutationId } }',
  '/repo/read.graphql': 'query { viewer { login } }',
};
const host: Host = {
  exists: (file) =>
    ['/repo', '/repo/src', '/repo/src/a.ts', '/repo/docs', '/other/b.ts'].includes(
      file,
    ) || file in FILES,
  readFile(file) {
    if (!(file in FILES)) throw new Error(`ENOENT: ${file}`);
    return FILES[file];
  },
};

const blocked = (command: string) => blockedAction(command, CWD, host);

// Each command under Problem items 1 and 2 of issue #558.
const MERGES = [
  'gh pr merge 12',
  'gh -R jirikrucek/ricochet-app pr merge 12 --squash',
  'gh pr --repo o/r merge 12',
  'gh api -X PUT repos/o/r/pulls/12/merge',
  'gh api graphql -F query=@merge.graphql',
  'gh api graphql -F query=@/repo/merge.graphql -F id=x',
  `gh api graphql -f query='mutation { mergePullRequest(input: {}) { clientMutationId } }'`,
  `gh api graphql -f query='mutation { enqueuePullRequest(input: {}) { clientMutationId } }'`,
  `gh api graphql --raw-field=query='mutation { enablePullRequestAutoMerge(input: {}) { clientMutationId } }'`,
  `gh api /graphql -f query='mutation { mergePullRequest(input: {}) { clientMutationId } }'`,
  `gh api https://api.github.com/graphql -f query='mutation { mergePullRequest(input: {}) { clientMutationId } }'`,
  `gh api graphql?x=1 -f query='mutation { enqueuePullRequest(input: {}) { clientMutationId } }'`,
  'gh api /graphql -F query=@merge.graphql',
  'gh api https://api.github.com/graphql -F query=@merge.graphql',
  'curl -X PUT https://api.github.com/repos/o/r/pulls/12/merge',
  'curl -X PUT -H "Authorization: Bearer $(gh auth token)" https://api.github.com/repos/o/r/pulls/12/merge',
  'TOKEN=$(gh auth token)',
  'gh auth token',
];

const DISCARDS = [
  'git -c k=v clean -fd',
  'git --no-pager clean -f',
  'git --git-dir=.git clean -f',
  'git --git-dir .git clean -f',
  'git -C /repo clean -fdx',
  'git reset --hard',
  'git reset --ha HEAD~1',
  'git reset --h',
  'git -C sub reset --hard',
  'git reset --merge',
  'git reset --keep',
  'git checkout src/a.ts',
  'git checkout HEAD src/a.ts',
  'git checkout main .',
  'git checkout .',
  'git checkout -- src/a.ts',
  'git checkout main -- missing.ts',
  `git checkout HEAD '*.ts'`,
  'git checkout -f',
  'git checkout -f main',
  'git checkout --force main',
  'git checkout -p',
  'git checkout --pathspec-from-file=list.txt',
  'git -C /other checkout b.ts',
  'cd /other && git checkout b.ts',
  'git switch -f main',
  'git switch --discard-changes main',
  'git restore src/a.ts',
  'git restore --staged --worktree src/a.ts',
  'git restore -SW src/a.ts',
  'git stash drop',
  'git stash clear',
  'git worktree remove --force ../wt',
  'git worktree remove -f ../wt',
  'git rm -f src/a.ts',
  'git rm -rf src',
  'git clean -f',
];

const ALLOWED = [
  'git clean -n',
  'git clean -nd',
  'git clean --dry-run -d',
  'git restore --staged src/a.ts',
  'git restore -S src/a.ts',
  'git checkout main',
  'git checkout -b chore/1-new-branch',
  'git checkout -b docs origin/main',
  'git switch -c chore/1-new-branch',
  'git commit -m "--hard"',
  'git commit -m "$(cat <<\'EOF\'\nfix: git reset --hard and gh pr merge\nEOF\n)"',
  'git reset HEAD~1',
  'git reset --soft HEAD~1',
  'git stash',
  'git stash pop',
  'git rm --cached src/a.ts',
  'git worktree remove ../wt',
  "gh api repos/jirikrucek/ricochet-app/pulls/12 --jq '{title, body, state, merged, user: .user.login, author_association, head: .head.ref}'",
  'gh pr view 12',
  'gh api graphql -F query=@read.graphql',
  'gh api /graphql -F query=@read.graphql',
  'gh api https://api.github.com/graphql -F query=@read.graphql',
  "gh api repos/o/r/issues/1/comments -f body='do not run gh pr merge or pulls/1/merge'",
  'curl https://api.github.com/repos/o/r/pulls/12',
  "echo 'git reset --hard' > notes.txt",
  'cat <<EOF\ngit clean -f\nEOF',
  'npm run verify',
];

describe('blockedAction', () => {
  it.each(MERGES)('denies a merge: %s', (command) => {
    expect(blocked(command)).toBeDefined();
  });

  it.each(DISCARDS)('denies a discard: %s', (command) => {
    expect(blocked(command)).toBeDefined();
  });

  it.each([...MERGES, ...DISCARDS])(
    'denies it inside sh -c and bash -c: %s',
    (command) => {
      const quoted = `'${command.replaceAll("'", `'\\''`)}'`;
      expect(blocked(`sh -c ${quoted}`)).toBeDefined();
      expect(blocked(`bash -lc ${quoted}`)).toBeDefined();
    },
  );

  it.each(ALLOWED)('lets it through: %s', (command) => {
    expect(blocked(command)).toBeUndefined();
  });

  it('denies a substitution inside a ${…} expansion', () => {
    expect(blocked('echo ${X:-$(git reset --hard)}')).toBe('`git reset --hard`');
    expect(blocked('echo ${X:-${Y:-`git clean -f`}}')).toBeDefined();
  });

  it('denies a command after others in a list', () => {
    expect(blocked('npm test && git reset --hard')).toBe('`git reset --hard`');
  });

  it('denies past assignments and wrappers, and a git by its path', () => {
    expect(blocked('GIT_DIR=.git env -u X /usr/bin/git clean -f')).toBeDefined();
    expect(blocked('command git clean -f')).toBeDefined();
  });

  it('denies past append and array assignments', () => {
    expect(blocked('A+=1 git clean -f')).toBeDefined();
    expect(blocked('A[0]=1 git clean -f')).toBeDefined();
  });

  it('reads the -c script after a shell option that takes a value', () => {
    expect(blocked("bash --rcfile x -c 'git clean -f'")).toBeDefined();
    expect(blocked("bash --init-file x -c 'git clean -f'")).toBeDefined();
  });

  it('runs the script a shell reads from a heredoc or a here-string', () => {
    expect(blocked('bash <<EOF\ngit clean -f\nEOF')).toBeDefined();
    expect(blocked("sh <<< 'gh pr merge 1'")).toBeDefined();
    expect(blocked('sh script.sh <<EOF\ngit clean -f\nEOF')).toBeUndefined();
  });

  it('reads no field or input file of a REST call', () => {
    expect(blocked('gh api R/issues/1 -X PATCH -F body=@missing.md')).toBeUndefined();
    expect(blocked('gh api R/issues/1/comments --input missing.json')).toBeUndefined();
    expect(blocked('gh api R/issues/1/comments --input -')).toBeUndefined();
    expect(blocked('gh api R/issues/1/comments -F body=@-')).toBeUndefined();
  });

  it('still denies the merge endpoint when a field file is missing', () => {
    expect(blocked('gh api -X PUT R/pulls/1/merge -F body=@missing.md')).toBeDefined();
  });

  it('reads a query file of gh api graphql wherever the endpoint stands', () => {
    expect(blocked('gh api -F query=@merge.graphql graphql')).toBeDefined();
    expect(blocked('gh api graphql --input merge.graphql')).toBeDefined();
    expect(() => blocked('gh api graphql --input missing.json')).toThrow('ENOENT');
    expect(() => blocked('gh api -F query=@missing.graphql graphql')).toThrow('ENOENT');
  });

  it.each([
    '/graphql',
    'https://api.github.com/graphql',
    'https://api.github.com/graphql?x=1',
    'graphql#f',
    'graphql/',
    'graphql//',
    'GraphQL',
    './graphql',
    'https://api.github.com/./graphql',
    'x/../graphql',
    '%67raphql',
    'graph%71l',
    '%2e/graphql',
    'https://api.github.com/graphql/?x=1',
    'https://github.example.com/api/graphql',
    'https://github.example.com/api/graphql/',
  ])('treats %s as the GraphQL endpoint', (endpoint) => {
    expect(
      blocked(
        `gh api ${endpoint} -f query='mutation { mergePullRequest(input: {}) { clientMutationId } }'`,
      ),
    ).toBeDefined();
    expect(blocked(`gh api ${endpoint} -F query=@merge.graphql`)).toBeDefined();
    expect(blocked(`gh api ${endpoint} --input merge.graphql`)).toBeDefined();
    expect(blocked(`gh api ${endpoint} -F query=@read.graphql`)).toBeUndefined();
    expect(() => blocked(`gh api ${endpoint} -F query=@missing.graphql`)).toThrow(
      'ENOENT',
    );
  });

  // The line breaks that `.` in a regular expression doesn't match (#747).
  it.each([
    ['LF', '\n'],
    ['CR', '\r'],
    ['U+2028', '\u2028'],
    ['U+2029', '\u2029'],
  ])(
    'treats graphql with %s in its fragment as the GraphQL endpoint',
    (_, lineBreak) => {
      expect(
        blocked(
          `gh api 'graphql#a${lineBreak}b' -f query='mutation { mergePullRequest(input: {}) { clientMutationId } }'`,
        ),
      ).toBeDefined();
    },
  );

  it('does not take a path whose segment only contains graphql for the GraphQL endpoint', () => {
    expect(blocked('gh api R/issues/1 -F body=@missing.md')).toBeUndefined();
    expect(blocked('gh api R/graphql-notes -F body=@missing.md')).toBeUndefined();
    expect(blocked('gh api R/graphql/notes -F body=@missing.md')).toBeUndefined();
  });

  it('ends the host of an endpoint at a query or a fragment', () => {
    expect(
      blocked('gh api https://api.github.com?x=/graphql -F body=@missing.md'),
    ).toBeUndefined();
    expect(
      blocked('gh api https://api.github.com#/graphql -F body=@missing.md'),
    ).toBeUndefined();
  });

  it('throws when it cannot read a query file', () => {
    expect(() => blocked('gh api graphql -F query=@missing.graphql')).toThrow(
      'ENOENT',
    );
    expect(() => blocked('gh api graphql -F query=@-')).toThrow('stdin');
  });
});

const input = (command: string) =>
  JSON.stringify({ cwd: CWD, tool_name: 'Bash', tool_input: { command } });

describe('hookOutput', () => {
  it('denies, naming the action and leaving it to the human', () => {
    const output = hookOutput(input('git reset --hard'), '/elsewhere', host);
    expect(output?.hookSpecificOutput).toMatchObject({
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
    });
    expect(output?.hookSpecificOutput.permissionDecisionReason).toMatch(
      /`git reset --hard`.*leaves both to the human/,
    );
  });

  it('reads paths from the input cwd', () => {
    expect(
      hookOutput(
        JSON.stringify({ cwd: '/other', tool_input: { command: 'git checkout b.ts' } }),
        CWD,
        host,
      ),
    ).toBeDefined();
  });

  it('lets an allowed command through', () => {
    expect(hookOutput(input('git status'), CWD, host)).toBeUndefined();
  });

  it('denies a command it cannot read when it names a verb', () => {
    const output = hookOutput(input("git clean -f 'oops"), CWD, host);
    expect(output?.hookSpecificOutput.permissionDecisionReason).toMatch(
      /couldn't read this command/,
    );
    expect(
      hookOutput(input('gh api graphql -F query=@missing.graphql'), CWD, host),
    ).toBeDefined();
  });

  it('lets through a REST call that posts a body file its own command writes', () => {
    const command =
      "mkdir -p /tmp/x1 && cat > /tmp/x1/body.md <<'EOF'\nMerge step\nEOF\n" +
      'gh api R/issues/596 -X PATCH -F body=@/tmp/x1/body.md';
    expect(hookOutput(input(command), CWD, host)).toBeUndefined();
  });

  it('denies a URL-spelled GraphQL call whose query file its own command writes', () => {
    const command =
      "cat > /tmp/x1/q.graphql <<'EOF'\nmutation { mergePullRequest(input: {}) { clientMutationId } }\nEOF\n" +
      'gh api https://api.github.com/graphql --input /tmp/x1/q.graphql';
    expect(hookOutput(input(command), CWD, host)).toBeDefined();
  });

  it('lets a command it cannot read through when it names no verb', () => {
    expect(hookOutput(input("echo 'oops"), CWD, host)).toBeUndefined();
  });

  it('reads unparsable input the same way', () => {
    expect(hookOutput('{ git reset --hard', CWD, host)).toBeDefined();
    expect(hookOutput('{ ls', CWD, host)).toBeUndefined();
  });

  // Codex may pass the command as its words, as it does for apply_patch.
  it('reads a command given as its words', () => {
    const words = (command: string[]) =>
      JSON.stringify({ cwd: CWD, tool_name: 'Bash', tool_input: { command } });
    expect(hookOutput(words(['bash', '-lc', 'git reset --hard']), CWD, host)).toBeDefined();
    expect(hookOutput(words(['git', 'checkout', 'HEAD', '--', "it's.ts"]), CWD, host)).toBeDefined();
    expect(hookOutput(words(['git', 'commit', '-m', 'a; git clean -f']), CWD, host)).toBeUndefined();
    expect(hookOutput(words(['git', 'status']), CWD, host)).toBeUndefined();
  });

  it('denies a command of another shape when it names a verb', () => {
    const odd = (command: unknown) => JSON.stringify({ tool_input: { command } });
    expect(hookOutput(odd(['git', 1, 'reset', '--hard']), CWD, host)).toBeDefined();
    expect(hookOutput(odd({ argv: 'git clean -f' }), CWD, host)).toBeDefined();
    expect(hookOutput(odd(1), CWD, host)).toBeUndefined();
  });

  it('lets a tool call without a command through', () => {
    expect(hookOutput(JSON.stringify({ tool_input: {} }), CWD, host)).toBeUndefined();
  });
});
