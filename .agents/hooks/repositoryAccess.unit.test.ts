import { describe, expect, it } from 'vitest';

import { blockedAction, type Host, hookOutput } from './mergeAndDiscard.ts';

const MUTATIONS = [
  'createRepositoryRuleset',
  'updateRepositoryRuleset',
  'deleteRepositoryRuleset',
  'createBranchProtectionRule',
  'updateBranchProtectionRule',
  'deleteBranchProtectionRule',
];
const query = (mutation: string) =>
  `mutation { ${mutation}(input: {}) { clientMutationId } }`;

// A file system with a query file per mutation, and one that only reads.
const FILES: Record<string, string> = {
  '/repo/read.graphql':
    'query { repository(owner: "o", name: "r") { rulesets(first: 9) { nodes { id } } } }',
  ...Object.fromEntries(MUTATIONS.map((name) => [`/repo/${name}.graphql`, query(name)])),
};
const host: Host = {
  exists: (file) => file in FILES,
  readFile(file) {
    if (!(file in FILES)) throw new Error(`ENOENT: ${file}`);
    return FILES[file];
  },
};
const blocked = (command: string) => blockedAction(command, '/repo', host);

const ENDPOINTS = [
  ['repos/o/r/collaborators/someone', 'collaborators'],
  ['repos/o/r/rulesets/1', 'rulesets'],
  ['repos/o/r/branches/main/protection', 'branch protection'],
];

describe.each(ENDPOINTS)('a call to %s', (endpoint, resource) => {
  const named = `a write to the ${resource} endpoint`;

  it.each([
    `gh api -X PUT ${endpoint}`,
    `gh api -XPUT ${endpoint}`,
    `gh api -X=PUT ${endpoint}`,
    `gh api -iXPUT ${endpoint}`,
    `gh api --method PUT ${endpoint}`,
    `gh api --method=PUT ${endpoint}`,
    `gh api ${endpoint} -X delete`,
    `gh api -X "$METHOD" ${endpoint}`,
    `gh api ${endpoint} -f permission=admin`,
    `gh api ${endpoint} -F enforcement=disabled`,
    `gh api ${endpoint} --raw-field=permission=admin`,
    `gh api ${endpoint} --input missing.json`,
    `gh api ${endpoint} --input -`,
    `curl -X PUT https://api.github.com/${endpoint}`,
    `curl -sSXDELETE https://api.github.com/${endpoint}`,
    `curl -sX DELETE https://api.github.com/${endpoint}`,
    `curl --request DELETE --url https://api.github.com/${endpoint}`,
    `curl --request=DELETE --url=https://api.github.com/${endpoint}`,
    `curl https://api.github.com/${endpoint} -d '{}'`,
    `curl https://api.github.com/${endpoint} -sd '{}'`,
    `curl https://api.github.com/${endpoint} --json '{}'`,
    `curl -T body.json https://api.github.com/${endpoint}`,
  ])('denies a write: %s', (command) => {
    expect(blocked(command)).toContain(named);
  });

  // curl still sends a file as PUT and a form as POST with --get.
  it.each(
    ['-G', '--get'].flatMap((get) =>
      [
        '-T body.json',
        '--upload-file body.json',
        '-F a=b',
        '--form a=b',
        '--form-string a=b',
      ].map((upload) => `curl ${get} ${upload} https://api.github.com/${endpoint}`),
    ),
  )('denies an upload with --get: %s', (command) => {
    expect(blocked(command)).toContain(named);
  });

  it.each([
    `gh api ${endpoint}`,
    `gh api -i ${endpoint}`,
    `gh api -X GET ${endpoint} -f per_page=100`,
    `gh api -X=GET ${endpoint}`,
    `gh api --method=HEAD ${endpoint}`,
    `curl https://api.github.com/${endpoint}`,
    `curl -sX GET https://api.github.com/${endpoint}`,
    `curl -G -d per_page=100 https://api.github.com/${endpoint}`,
    `curl --get -d per_page=100 https://api.github.com/${endpoint}`,
    `curl --get --json '{}' https://api.github.com/${endpoint}`,
    `curl -sSI https://api.github.com/${endpoint}`,
  ])('lets a read through: %s', (command) => {
    expect(blocked(command)).toBeUndefined();
  });
});

describe('the spellings of an endpoint', () => {
  it.each([
    'repos/o/r/rulesets',
    '/repos/o/r/rulesets/',
    'https://api.github.com/repos/o/r/rulesets?x=1',
    'repos/{owner}/{repo}/rulesets',
    '"$R/rulesets"',
    'repos/o/r/x/../rulesets',
    'repos/o/r/%72ulesets',
    'repositories/1/collaborators/someone/',
    'repos/o/r/branches/feature/x/protection',
    'repos/o/r/branches/feature%2Fx/protection',
    'repos/o/r/branches/main/protection/enforce_admins',
  ])('denies a write to %s', (endpoint) => {
    expect(blocked(`gh api -X POST ${endpoint}`)).toBeDefined();
  });

  it.each([
    'repos/o/r/branches/main/rename',
    'repos/o/r/labels/rulesets-ci',
    'repos/o/r/labels?name=x/rulesets',
  ])('lets a write to %s through', (endpoint) => {
    expect(blocked(`gh api -X POST ${endpoint}`)).toBeUndefined();
  });
});

// The line breaks that `.` in a regular expression doesn't match (#747).
const LINE_BREAKS = [
  ['LF', '\n'],
  ['CR', '\r'],
  ['U+2028', '\u2028'],
  ['U+2029', '\u2029'],
];

describe.each(LINE_BREAKS)('an endpoint with %s in its fragment', (_, lineBreak) => {
  it.each([
    `gh api -X POST 'repos/o/r/rulesets#a${lineBreak}b'`,
    `gh api -X DELETE 'repos/o/r/branches/main/protection#a${lineBreak}b'`,
    `curl -X POST 'https://api.github.com/repos/o/r/rulesets#a${lineBreak}b'`,
  ])('denies a write: %j', (command) => {
    expect(blocked(command)).toBeDefined();
  });
});

describe('gh api graphql', () => {
  it.each(MUTATIONS)('denies the %s mutation in a field and in a file', (name) => {
    for (const command of [
      `gh api graphql -f query='${query(name)}'`,
      `gh api graphql -F query=@${name}.graphql`,
      `gh api graphql -F=query=@${name}.graphql`,
      `gh api graphql --input ${name}.graphql`,
    ]) {
      expect(blocked(command)).toContain(`the \`${name}\` mutation`);
    }
  });

  it('lets a query of the rulesets through', () => {
    expect(blocked('gh api graphql -F query=@read.graphql')).toBeUndefined();
  });
});

describe('other GitHub commands', () => {
  // The Issue Tracker Guide's commands that write, and its rules reads.
  it.each([
    "gh api repos/o/r/issues -f title='Keep rulesets' -F body=@body.md -f type='harness' -f 'labels[]=ready-for-human' --jq '{number}'",
    "gh api -X PATCH repos/o/r/issues/1 -f title='x' -F body=@body.md",
    "gh api -X PATCH repos/o/r/issues/1 -f status='In progress'",
    'gh api -X PATCH repos/o/r/issues/1 -f state=closed -f state_reason=completed',
    "gh api repos/o/r/issues/1/labels -f 'labels[]=ready-for-agent'",
    'gh api -X DELETE repos/o/r/issues/1/labels/ready-for-agent',
    "gh api repos/o/r/issues/1/comments -F body=@body.md --jq '{id, html_url}'",
    "gh api repos/o/r/issues/1/comments -f body='see repos/o/r/rulesets/1'",
    "gh api repos/o/r/pulls -f title='x' -f head=chore/1-x -f base=main -F body=@body.md --jq .html_url",
    'gh api repos/o/r/pulls/1/comments/2/replies -F body=@body.md',
    'gh api repos/o/r/rules/branches/main',
    `curl https://api.github.com/repos/o/r/issues/1/comments -d '{"body":"see repos/o/r/rulesets/1"}'`,
  ])('lets it through: %s', (command) => {
    expect(blocked(command)).toBeUndefined();
  });
});

describe('hookOutput', () => {
  const reason = (command: string) =>
    hookOutput(JSON.stringify({ tool_input: { command } }), '/repo', host)
      ?.hookSpecificOutput.permissionDecisionReason;

  it('names the action and leaves it to the human', () => {
    expect(reason('gh api -X DELETE repos/o/r/rulesets/1')).toMatch(
      /`gh api` with a write to the rulesets endpoint.*left to the human/,
    );
  });

  it('denies a command it cannot read when it names an access endpoint', () => {
    for (const [endpoint] of ENDPOINTS) {
      expect(reason(`gh api -X DELETE ${endpoint} -f x='oops`)).toMatch(
        /couldn't read this command/,
      );
    }
  });
});
