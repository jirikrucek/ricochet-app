// The harness adapters of the review lens eval (docs/guides/evals-guide.md):
// how one run starts Claude Code or Codex headless in a checkout, and how its
// output reads. Each starts its harness with read-only tools, no hooks and
// none of the user's own settings and memory, because a run has no sandbox
// around it and the hook that blocks merging and discarding is off with the
// rest.

import path from 'node:path';

export const HARNESSES = ['claude', 'codex'] as const;
export type Harness = (typeof HARNESSES)[number];

/** What a run tests a lens on. */
export type Config = { harness: Harness; model: string; effort: string };

/** A model or effort name, safe as a command argument and a folder name. */
const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** Reads a config written as `<harness>:<model>:<effort>`. */
export function parseConfig(text: string): Config {
  const [harness, model, effort, ...rest] = text.split(':');
  if (
    !HARNESSES.includes(harness as Harness) ||
    !NAME.test(model ?? '') ||
    !NAME.test(effort ?? '') ||
    rest.length > 0
  ) {
    throw new Error(
      `"${text}" is not a config: write <harness>:<model>:<effort>, with ${HARNESSES.join(' or ')} as the harness, such as claude:sonnet:medium.`,
    );
  }
  return { harness: harness as Harness, model, effort };
}

/** A config as `parseConfig` reads it. */
export const configLabel = ({ harness, model, effort }: Config) =>
  `${harness}:${model}:${effort}`;

/** The tokens of one run. `input` counts every input token, cached or not. */
export type Tokens = { input: number; cachedInput: number; output: number };

export type AgentOutput = {
  /** The lens's report: the agent's last message. */
  report: string;
  tokens: Tokens;
  /** The models the harness says it ran, or the one asked for. */
  models: string[];
  /** The usage as the harness reports it. */
  usage: unknown;
};

/** What a run's command takes besides its config. */
export type RunContext = {
  /** The folders no lens may read: see `deniedReads`. */
  denyRead: string[];
};

/**
 * An error the harness itself reported in its output, as against a problem the
 * adapter found in reading it, such as output with no completed turn.
 */
export class HarnessError extends Error {}

export type Adapter = {
  /** The harness's executable. */
  file: string;
  /** The arguments that print the harness's version. */
  versionArgs: string[];
  /** The arguments of one run. The prompt goes in on stdin. */
  args(config: Config, context: RunContext): string[];
  /** Variables the run sets on top of the kept environment. */
  env: Record<string, string>;
  /**
   * Reads what the harness printed. Throws when the run failed: a
   * `HarnessError` for an error the harness reported, any other error for
   * output it could not read.
   */
  parse(stdout: string, config: Config): AgentOutput;
};

// The tools a Claude Code lens gets. In the `dontAsk` permission mode a call
// that would ask for permission is denied instead, which leaves the reads
// inside the checkout and the read-only commands Claude Code allows without a
// rule, such as `git diff` (docs/guides/evals-guide.md says what was checked).
export const CLAUDE_TOOLS = ['Read', 'Grep', 'Glob', 'Bash', 'Skill'] as const;

type ClaudeResult = {
  is_error?: boolean;
  subtype?: string;
  result?: unknown;
  modelUsage?: Record<
    string,
    {
      inputTokens?: number;
      outputTokens?: number;
      cacheReadInputTokens?: number;
      cacheCreationInputTokens?: number;
    }
  >;
};

const claude: Adapter = {
  file: 'claude',
  versionArgs: ['--version'],
  args: ({ model, effort }, { denyRead }) => [
    '--print',
    '--output-format',
    'json',
    '--model',
    model,
    '--effort',
    effort,
    // The checkout's CLAUDE.md and skills, and no user or local settings.
    '--setting-sources',
    'project',
    // The checkout's own settings name the repository's hooks. A deny rule
    // wins over an allow rule, also one in the settings of a case's commit, and
    // `//` starts a path from the top of the file system.
    '--settings',
    JSON.stringify({
      disableAllHooks: true,
      permissions: {
        deny: denyRead.map((folder) => `Read(/${folder}/**)`),
      },
    }),
    '--strict-mcp-config',
    '--permission-mode',
    'dontAsk',
    '--tools',
    CLAUDE_TOOLS.join(','),
    '--no-session-persistence',
  ],
  env: { CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' },
  parse(stdout) {
    const output = JSON.parse(stdout) as ClaudeResult;
    if (output.is_error || typeof output.result !== 'string') {
      // On an error the result is its message, such as that of a missing login.
      const reason =
        (typeof output.result === 'string' && output.result) ||
        (output.subtype ?? 'no result');
      const message = `Claude Code ended without a report (${reason}).`;
      // Only `is_error` is an error the harness reported: a result that is
      // missing without it is a problem in reading the output.
      throw output.is_error ? new HarnessError(message) : new Error(message);
    }
    const usage = output.modelUsage ?? {};
    const tokens: Tokens = { input: 0, cachedInput: 0, output: 0 };
    for (const model of Object.values(usage)) {
      const cached = model.cacheReadInputTokens ?? 0;
      tokens.input +=
        (model.inputTokens ?? 0) +
        cached +
        (model.cacheCreationInputTokens ?? 0);
      tokens.cachedInput += cached;
      tokens.output += model.outputTokens ?? 0;
    }
    return {
      report: output.result,
      tokens,
      models: Object.keys(usage).sort(),
      usage,
    };
  },
};

type CodexEvent = {
  type?: string;
  message?: string;
  error?: { message?: string };
  item?: { type?: string; text?: string };
  usage?: {
    input_tokens?: number;
    cached_input_tokens?: number;
    output_tokens?: number;
  };
};

/** The name of the permissions profile a Codex run starts with. */
const CODEX_PROFILE = 'lens-eval';

const codex: Adapter = {
  file: 'codex',
  versionArgs: ['--version'],
  args: ({ model, effort }, { denyRead }) => [
    'exec',
    '--json',
    '--ephemeral',
    // A permissions profile of the run's own, in place of `--sandbox
    // read-only`: that sandbox refuses writes and not reads, and it wins over
    // a profile when both are given. A path reads the same as a TOML string
    // and as a JSON one.
    '--config',
    `default_permissions="${CODEX_PROFILE}"`,
    '--config',
    `permissions.${CODEX_PROFILE}.extends=":read-only"`,
    '--config',
    `permissions.${CODEX_PROFILE}.filesystem={${denyRead.map((folder) => `${JSON.stringify(folder)}="deny"`).join(', ')}}`,
    '--model',
    model,
    '--effort',
    effort,
    // A fresh checkout is untrusted, so Codex loads none of its `.codex/`
    // config, rules and hooks. These turn off the user's own.
    '--ignore-user-config',
    '--ignore-rules',
    '--no-read-memories',
    '--disable',
    'hooks',
    '--no-subagents',
    '--color',
    'never',
    '-',
  ],
  env: {},
  parse(stdout, config) {
    const events = stdout
      .split('\n')
      .filter((line) => line.trim().startsWith('{'))
      .map((line) => JSON.parse(line) as CodexEvent);
    const report = events
      .filter(
        ({ type, item }) =>
          type === 'item.completed' && item?.type === 'agent_message',
      )
      .at(-1)?.item?.text;
    const usage = events
      .filter(({ type }) => type === 'turn.completed')
      .map((event) => event.usage ?? {});
    // An `error` event alone doesn't fail a run: Codex also reports with one
    // a problem it gets over, and the turn then still completes.
    const failure =
      events.find(({ type }) => type === 'turn.failed') ??
      (usage.length === 0
        ? events.find(({ type }) => type === 'error')
        : undefined);
    if (failure) {
      throw new HarnessError(
        `Codex ended without a report (${failure.error?.message ?? failure.message ?? failure.type}).`,
      );
    }
    if (report === undefined || usage.length === 0) {
      throw new Error('Codex ended without a report (no completed turn).');
    }
    const tokens: Tokens = { input: 0, cachedInput: 0, output: 0 };
    for (const turn of usage) {
      tokens.input += turn.input_tokens ?? 0;
      tokens.cachedInput += turn.cached_input_tokens ?? 0;
      tokens.output += turn.output_tokens ?? 0;
    }
    // Codex's events don't name the model it ran.
    return { report, tokens, models: [config.model], usage };
  },
};

export const ADAPTERS: Record<Harness, Adapter> = { claude, codex };

/**
 * Why a harness run failed, in one line, from the most to the least telling:
 * the error the harness reports in its output, the end of what it wrote to
 * stderr, the adapter's other error in reading the output, then the end of
 * the output. The error comes before stderr because a harness can write a
 * warning there that has nothing to do with the failure, such as Codex's
 * about approvals.
 */
export function failureReason(
  { stdout, stderr }: { stdout: string; stderr: string },
  parse: () => unknown,
): string {
  let unreadable: Error | undefined;
  try {
    parse();
  } catch (error) {
    if (error instanceof HarnessError) return error.message;
    if (error instanceof Error && !(error instanceof SyntaxError)) {
      unreadable = error;
    }
  }
  const lastLines = stderr.trim().split('\n').slice(-3).join(' | ');
  if (lastLines !== '') return lastLines.slice(-500);
  return (
    unreadable?.message ?? (stdout.trim().slice(-500) || 'it printed nothing')
  );
}

// The variables that move a harness's or a tool's login out of the home folder.
const LOGIN_FOLDERS = [
  'CODEX_HOME',
  'CLAUDE_CONFIG_DIR',
  'XDG_CONFIG_HOME',
  'XDG_DATA_HOME',
];

const isInside = (folder: string, root: string) =>
  folder === root || folder.startsWith(root + path.sep);

export type DeniedReadsOptions = {
  /** Every checkout of the repository: the main one and each worktree. */
  checkouts: string[];
  home: string;
  /** The folder the runs' checkouts are built in. */
  tmp: string;
  env: Record<string, string | undefined>;
};

/**
 * The folders no lens may read. A run has none of the sandbox settings that
 * keep an agent's session out of the logins, so each adapter denies these
 * folders itself:
 *
 * - the home folder, with the logins and the records of the sessions that
 *   wrote the cases, and a login folder a variable moves out of it;
 * - the folder that holds each checkout of the repository, since every
 *   checkout has the case files, and the main one can have the production data
 *   in `supabase/data/production/`. The folder and not the checkout, because
 *   Codex tells the model the paths it denies, and a worktree's name has its
 *   branch in it.
 *
 * Throws when the runs' own checkouts would be inside one of them.
 */
export function deniedReads({
  checkouts,
  home,
  tmp,
  env,
}: DeniedReadsOptions): string[] {
  const folders = [
    home,
    ...LOGIN_FOLDERS.flatMap((name) => env[name] || []),
    // A checkout at the top of the file system has no folder to deny but itself.
    ...checkouts.map((checkout) =>
      path.dirname(checkout) === path.parse(checkout).root
        ? checkout
        : path.dirname(checkout),
    ),
  ].map((folder) => path.resolve(folder));
  const denied = [...new Set(folders)].filter(
    (folder) =>
      !folders.some((other) => other !== folder && isInside(folder, other)),
  );
  const around = denied.find((folder) => isInside(path.resolve(tmp), folder));
  if (around !== undefined) {
    throw new Error(
      `The temp folder ${tmp} is inside ${around}, which no lens may read, so a lens could not read its own checkout. Set TMPDIR to a folder outside it.`,
    );
  }
  return denied;
}

// The variables a run keeps from the environment the eval starts in: what a
// harness needs to find its login and reach its API. Left out on purpose are
// API keys, since runs use the subscription logins, and anything that names
// the repository the eval runs from, where the case files are: `runEnv` also
// takes that repository's folders off the PATH, where `npm run` puts its
// `node_modules/.bin`.
const KEPT_ENV =
  /^(PATH|HOME|USER|LOGNAME|SHELL|TERM|TMPDIR|TZ|LANG|LC_.*|CODEX_HOME|CLAUDE_CONFIG_DIR|XDG_.*|(HTTPS?|NO|ALL)_PROXY|(https?|no|all)_proxy|NODE_EXTRA_CA_CERTS|SSL_CERT_(FILE|DIR))$/;

/** The environment of one run, started from the repository at `root`. */
export function runEnv(
  adapter: Adapter,
  env: Record<string, string | undefined>,
  root: string,
): Record<string, string> {
  const kept: Record<string, string> = {};
  for (const [name, value] of Object.entries(env)) {
    if (value !== undefined && KEPT_ENV.test(name)) kept[name] = value;
  }
  if (kept.PATH !== undefined) {
    kept.PATH = kept.PATH.split(path.delimiter)
      .filter((folder) => !isInside(path.resolve(folder), root))
      .join(path.delimiter);
  }
  return { ...kept, ...adapter.env };
}
