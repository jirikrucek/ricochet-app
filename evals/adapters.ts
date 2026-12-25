// The harness adapters of the review lens eval (docs/guides/evals-guide.md):
// how one run starts Claude Code or Codex headless in a checkout, and how its
// output reads. Each starts its harness with read-only tools, no hooks and
// none of the user's own settings and memory, because a run has no sandbox
// around it and the hook that blocks merging and discarding is off with the
// rest.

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

export type Adapter = {
  /** The harness's executable. */
  file: string;
  /** The arguments that print the harness's version. */
  versionArgs: string[];
  /** The arguments of one run. The prompt goes in on stdin. */
  args(config: Config): string[];
  /** Variables the run sets on top of the kept environment. */
  env: Record<string, string>;
  /** Reads what the harness printed. Throws when the run failed. */
  parse(stdout: string, config: Config): AgentOutput;
};

// The tools a Claude Code lens gets. In the `dontAsk` permission mode, Read,
// Grep and Glob reach only the checkout, and Bash runs only the read-only
// commands Claude Code allows without a rule, such as `git diff`: every other
// call is denied instead of asked about.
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
  args: ({ model, effort }) => [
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
    // The checkout's own settings name the repository's hooks.
    '--settings',
    JSON.stringify({ disableAllHooks: true }),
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
      throw new Error(`Claude Code ended without a report (${reason}).`);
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

const codex: Adapter = {
  file: 'codex',
  versionArgs: ['--version'],
  args: ({ model, effort }) => [
    'exec',
    '--json',
    '--ephemeral',
    '--sandbox',
    'read-only',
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
    const failure = events.find(
      ({ type }) => type === 'error' || type === 'turn.failed',
    );
    if (failure) {
      throw new Error(
        `Codex ended without a report (${failure.error?.message ?? failure.message ?? failure.type}).`,
      );
    }
    const report = events
      .filter(
        ({ type, item }) =>
          type === 'item.completed' && item?.type === 'agent_message',
      )
      .at(-1)?.item?.text;
    const usage = events
      .filter(({ type }) => type === 'turn.completed')
      .map((event) => event.usage ?? {});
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

// The variables a run keeps from the environment the eval starts in: what a
// harness needs to find its login and reach its API. Left out on purpose are
// API keys, since runs use the subscription logins, and anything that names
// the repository the eval runs from, where the case files are.
const KEPT_ENV =
  /^(PATH|HOME|USER|LOGNAME|SHELL|TERM|TMPDIR|TZ|LANG|LC_.*|CODEX_HOME|CLAUDE_CONFIG_DIR|XDG_.*|(HTTPS?|NO|ALL)_PROXY|(https?|no|all)_proxy|NODE_EXTRA_CA_CERTS|SSL_CERT_(FILE|DIR))$/;

/** The environment of one run. */
export function runEnv(
  adapter: Adapter,
  env: Record<string, string | undefined>,
): Record<string, string> {
  const kept: Record<string, string> = {};
  for (const [name, value] of Object.entries(env)) {
    if (value !== undefined && KEPT_ENV.test(name)) kept[name] = value;
  }
  return { ...kept, ...adapter.env };
}
