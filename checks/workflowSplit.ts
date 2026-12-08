// The pure core of the workflow split check (#388): a job that holds a write
// permission runs no third-party code. The rule and the reasons are in the
// GitHub Automation Guide, section "Third-party code never shares a job with
// a write token". checkWorkflowSplit.ts feeds it the files of
// .github/workflows/.

import { parse } from 'yaml';

export const GUIDE_SECTION =
  'docs/guides/github-automation-guide.md#third-party-code-never-shares-a-job-with-a-write-token';

export type Violation = {
  file: string;
  job: string;
  step: string;
  /** What the step runs that a write job may not. */
  reason: string;
  /** The write permissions the job holds. */
  writes: string[];
};

// Commands that fetch and run code the repository doesn't control: package
// managers and the runners that come with them. A write job's other
// commands, such as gh, jq, curl, git, bash and node on the repository's own
// scripts, are the guide's allowed tools, so they aren't listed.
const THIRD_PARTY_COMMANDS = [
  'npm',
  'npx',
  'pnpm',
  'pnpx',
  'yarn',
  'bun',
  'bunx',
  'corepack',
  'pip',
  'pip3',
  'pipx',
  'uv',
  'uvx',
  'gem',
  'cargo',
];

// The actions a write job may use: they fetch the repository and pass files
// between jobs, and run none of the repository's dependencies. Any other
// action, a local one included, might run third-party code.
const ALLOWED_ACTIONS = ['actions/checkout', 'actions/download-artifact'];

// Words that start a command when a line has no operator before it: shell
// keywords and wrappers that run what follows.
const COMMAND_PREFIXES = [
  'if',
  'then',
  'else',
  'elif',
  'do',
  'while',
  'until',
  'time',
  'exec',
  'sudo',
  'env',
  'command',
  'nohup',
  'xargs',
];

type Permissions = string | Record<string, unknown> | null | undefined;

/**
 * The permissions a job holds that can write, such as `contents: write`.
 * A job's own `permissions` replace the workflow's, as GitHub does. With
 * neither set the token has the repository's default permissions, which
 * this check assumes can write, as `write-all` does.
 */
export function writePermissions(
  workflow: Permissions,
  job: Permissions,
): string[] {
  const permissions = job === undefined ? workflow : job;
  if (permissions === undefined) return ['the default permissions'];
  if (permissions === 'write-all') return ['write-all'];
  if (typeof permissions !== 'object' || permissions === null) return [];
  return Object.entries(permissions)
    .filter(([, level]) => level === 'write')
    .map(([scope]) => `${scope}: write`);
}

/**
 * The third-party command a `run:` script starts, if it starts one. A
 * heuristic over the script's text, not a shell parser: it knows the
 * commands in THIRD_PARTY_COMMANDS, started on their own, quoted, with a
 * path, after `bash -c`, `!` or an assignment, and `node` running a
 * `node_modules` file or a package.json script. Other ways to fetch and run
 * code, such as `curl | sh` or `docker run`, are for the review the guide
 * asks for.
 */
export function thirdPartyCommand(script: string): string | undefined {
  const code = script
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('#'))
    .join('\n');
  const names = THIRD_PARTY_COMMANDS.join('|');
  const prefixes = COMMAND_PREFIXES.join('|');
  // A command starts the script, a line, or follows an operator, a
  // subshell or a substitution, after any assignments and prefixes.
  const start = String.raw`(?:^|[;&|(){}\x60\n]|\$\()`;
  const assignment = String.raw`\w+=(?:"[^"]*"|'[^']*'|\S*)`;
  const wrapper = String.raw`(?:${prefixes}|!|(?:ba|z|da)?sh[ \t]+-\w*c|(?:timeout|nice)(?:[ \t]+(?:-\S+|\d\S*))+)`;
  const command = [
    String.raw`\S*node_modules/\S*`,
    String.raw`node[ \t]+(?:-\S+[ \t]+)*(?:--run\b|\S*node_modules/\S*)`,
    String.raw`["']?(?:[^\s"';&|]*/)?(?:${names})["']?`,
  ].join('|');
  const pattern = new RegExp(
    String.raw`${start}[ \t]*(?:(?:${assignment}|${wrapper})[ \t]+["']?)*(${command})(?=[\s;&|)}\x60"']|$)`,
  );
  const match = pattern.exec(code);
  if (!match) return undefined;
  const line = code.slice(match.index + match[0].length - match[1].length);
  return line.split('\n')[0].trim().slice(0, 60);
}

type Step = { name?: string; id?: string; run?: string; uses?: string };
type Job = {
  permissions?: Permissions;
  uses?: string;
  steps?: Step[];
};
type Workflow = { permissions?: Permissions; jobs?: Record<string, Job> };

const describeStep = (step: Step, index: number) =>
  `step ${index + 1}${step.name ? ` "${step.name}"` : step.id ? ` (${step.id})` : ''}`;

/** What a step of a write job runs that the guide doesn't allow, if anything. */
function disallowed(step: Step): string | undefined {
  if (typeof step.run === 'string') {
    const command = thirdPartyCommand(step.run);
    return command ? `runs \`${command}\`` : undefined;
  }
  if (typeof step.uses === 'string') {
    const action = step.uses.split('@')[0];
    if (!ALLOWED_ACTIONS.includes(action)) return `uses \`${step.uses}\``;
  }
  return undefined;
}

/**
 * The steps of a workflow file's write jobs that run third-party code.
 * Throws when the file isn't a workflow, so a file the parser can't read
 * can't pass by having no jobs.
 */
export function findViolations(file: string, source: string): Violation[] {
  const workflow = parse(source, { merge: true }) as Workflow | null;
  if (!workflow || typeof workflow !== 'object' || !workflow.jobs)
    throw new Error(`${file} has no jobs`);

  return Object.entries(workflow.jobs).flatMap(([name, job]) => {
    if (!job || typeof job !== 'object')
      throw new Error(`${file}, job "${name}" has no body`);
    const writes = writePermissions(workflow.permissions, job.permissions);
    if (writes.length === 0) return [];
    // A job that calls a reusable workflow has its steps elsewhere.
    if (job.uses)
      return [
        {
          file,
          job: name,
          step: 'the job',
          reason: `calls \`${job.uses}\`, whose steps this check doesn't read`,
          writes,
        },
      ];
    return (job.steps ?? []).flatMap((step, index) => {
      const reason = disallowed(step);
      return reason
        ? [{ file, job: name, step: describeStep(step, index), reason, writes }]
        : [];
    });
  });
}

/** One error line for a violation, with the way out. */
export function describeViolation(violation: Violation): string {
  const { file, job, step, reason, writes } = violation;
  return `${file}, job "${job}", ${step}: ${reason} in a job with ${writes.join(', ')}. Run third-party code in a job with a read-only token and hand its result over as an artifact; see ${GUIDE_SECTION}.`;
}
