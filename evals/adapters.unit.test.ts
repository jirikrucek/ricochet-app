import { describe, expect, it } from 'vitest';

import {
  ADAPTERS,
  type Config,
  configLabel,
  deniedReads,
  failureReason,
  parseConfig,
  runEnv,
} from './adapters';

const claudeConfig: Config = {
  harness: 'claude',
  model: 'sonnet',
  effort: 'medium',
};
const codexConfig: Config = {
  harness: 'codex',
  model: 'gpt-6.2-sol',
  effort: 'high',
};

const checkouts = [
  '/workspaces/ricochet-app',
  '/workspaces/ricochet-app-chore-1-a-branch',
];
const denyRead = deniedReads({
  checkouts,
  home: '/home/player',
  tmp: '/tmp',
  env: {},
});

/** The value that follows a flag in a command's arguments. */
const valueOf = (args: string[], flag: string) => args[args.indexOf(flag) + 1];

describe('parseConfig', () => {
  it('reads a harness, a model and an effort', () => {
    expect(parseConfig('claude:sonnet:medium')).toEqual(claudeConfig);
    expect(parseConfig('codex:gpt-6.2-sol:high')).toEqual(codexConfig);
  });

  it('writes a config back as it reads it', () => {
    expect(configLabel(codexConfig)).toBe('codex:gpt-6.2-sol:high');
  });

  it.each([
    ['an unknown harness', 'opencode:big-pickle:high'],
    ['no effort', 'claude:sonnet'],
    ['a fourth part', 'claude:sonnet:medium:fast'],
    ['a model that is an option', 'claude:--model:medium'],
    ['a model that is a path', 'claude:../sonnet:medium'],
  ])('refuses %s', (_name, text) => {
    expect(() => parseConfig(text)).toThrow(`"${text}" is not a config`);
  });
});

describe('the Claude Code adapter', () => {
  const args = ADAPTERS.claude.args(claudeConfig, { denyRead });

  it('starts Claude Code headless on the model and effort of the config', () => {
    expect(ADAPTERS.claude.file).toBe('claude');
    expect(args).toContain('--print');
    expect(valueOf(args, '--model')).toBe('sonnet');
    expect(valueOf(args, '--effort')).toBe('medium');
    expect(valueOf(args, '--output-format')).toBe('json');
  });

  it('gives the lens read-only tools: no tool that edits, and no call that would ask', () => {
    expect(valueOf(args, '--tools')).toBe('Read,Grep,Glob,Bash,Skill');
    expect(valueOf(args, '--permission-mode')).toBe('dontAsk');
    expect(args).not.toContain('--allowedTools');
    expect(args).not.toContain('--dangerously-skip-permissions');
  });

  it("denies reading the home folder and the folder of the repository's checkouts", () => {
    expect(JSON.parse(valueOf(args, '--settings')).permissions).toEqual({
      deny: ['Read(//home/player/**)', 'Read(//workspaces/**)'],
    });
  });

  it("turns off hooks, and the user's own settings, MCP servers and memory", () => {
    expect(valueOf(args, '--setting-sources')).toBe('project');
    expect(JSON.parse(valueOf(args, '--settings'))).toMatchObject({
      disableAllHooks: true,
    });
    expect(args).toContain('--strict-mcp-config');
    expect(args).toContain('--no-session-persistence');
    expect(ADAPTERS.claude.env).toEqual({
      CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1',
    });
  });

  it('reads the report and adds up the tokens of every model', () => {
    const stdout = JSON.stringify({
      is_error: false,
      subtype: 'success',
      result: 'The report.',
      modelUsage: {
        'claude-sonnet-5-6': {
          inputTokens: 4,
          outputTokens: 800,
          cacheReadInputTokens: 30_000,
          cacheCreationInputTokens: 28_000,
        },
        'claude-haiku-5-5': { inputTokens: 1_000, outputTokens: 100 },
      },
    });

    expect(ADAPTERS.claude.parse(stdout, claudeConfig)).toMatchObject({
      report: 'The report.',
      tokens: { input: 59_004, cachedInput: 30_000, output: 900 },
      models: ['claude-haiku-5-5', 'claude-sonnet-5-6'],
    });
  });

  it('fails on a run that ended in an error', () => {
    const stdout = JSON.stringify({
      is_error: true,
      subtype: 'error_during_execution',
      result: '',
    });

    expect(() => ADAPTERS.claude.parse(stdout, claudeConfig)).toThrow(
      'Claude Code ended without a report (error_during_execution).',
    );
  });

  it("names the error's own message when the run has one", () => {
    const stdout = JSON.stringify({
      is_error: true,
      subtype: 'success',
      result: 'Not logged in · Please run /login',
    });

    expect(() => ADAPTERS.claude.parse(stdout, claudeConfig)).toThrow(
      'Claude Code ended without a report (Not logged in · Please run /login).',
    );
  });
});

describe('the Codex adapter', () => {
  const args = ADAPTERS.codex.args(codexConfig, { denyRead });
  /** The values of the `--config` flags, by key. */
  const overrides = new Map(
    args.flatMap((arg, index): [string, string][] => {
      if (arg !== '--config') return [];
      const [key, ...value] = args[index + 1].split('=');
      return [[key, value.join('=')]];
    }),
  );

  it('starts Codex headless on the model and effort of the config', () => {
    expect(ADAPTERS.codex.file).toBe('codex');
    expect(args[0]).toBe('exec');
    expect(valueOf(args, '--model')).toBe('gpt-6.2-sol');
    expect(valueOf(args, '--effort')).toBe('high');
    expect(args).toContain('--json');
    // The prompt comes in on stdin.
    expect(args.at(-1)).toBe('-');
  });

  it('gives the lens read-only tools: a permissions profile that refuses every write', () => {
    expect(overrides.get('default_permissions')).toBe('"lens-eval"');
    expect(overrides.get('permissions.lens-eval.extends')).toBe('":read-only"');
    // `--sandbox` wins over the profile, and would let the denied reads in.
    expect(args).not.toContain('--sandbox');
    expect(args).not.toContain('--dangerously-bypass-approvals-and-sandbox');
    expect(args).not.toContain('--approve-for-me');
    expect(args).not.toContain('--trust');
  });

  it("denies reading the home folder and the folder of the repository's checkouts", () => {
    expect(overrides.get('permissions.lens-eval.filesystem')).toBe(
      '{"/home/player"="deny", "/workspaces"="deny"}',
    );
  });

  it("turns off hooks, sub-agents, and the user's own settings, rules and memory", () => {
    expect(valueOf(args, '--disable')).toBe('hooks');
    expect(args).toContain('--no-subagents');
    expect(args).toContain('--ignore-user-config');
    expect(args).toContain('--ignore-rules');
    expect(args).toContain('--no-read-memories');
    expect(args).toContain('--ephemeral');
  });

  const events = (...lines: object[]) =>
    lines.map((line) => JSON.stringify(line)).join('\n');
  const message = (text: string) => ({
    type: 'item.completed',
    item: { type: 'agent_message', text },
  });

  it('reads the last message as the report, and the tokens of each turn', () => {
    const stdout = events(
      { type: 'thread.started', thread_id: 'one' },
      message('I will read the diff.'),
      { type: 'item.completed', item: { type: 'command_execution' } },
      message('The report.'),
      {
        type: 'turn.completed',
        usage: {
          input_tokens: 64_000,
          cached_input_tokens: 54_000,
          output_tokens: 300,
        },
      },
    );

    expect(ADAPTERS.codex.parse(stdout, codexConfig)).toMatchObject({
      report: 'The report.',
      tokens: { input: 64_000, cachedInput: 54_000, output: 300 },
      models: ['gpt-6.2-sol'],
    });
  });

  it('skips a line that is not an event', () => {
    const stdout = [
      'Reading additional input from stdin.',
      events(message('The report.'), { type: 'turn.completed', usage: {} }),
    ].join('\n');

    expect(ADAPTERS.codex.parse(stdout, codexConfig).report).toBe(
      'The report.',
    );
  });

  it('fails on a turn that failed', () => {
    const stdout = events(message('Partial.'), {
      type: 'turn.failed',
      error: { message: 'usage limit reached' },
    });

    expect(() => ADAPTERS.codex.parse(stdout, codexConfig)).toThrow(
      'Codex ended without a report (usage limit reached).',
    );
  });

  it('reads a run that reported an error and then completed its turn', () => {
    const stdout = events(
      { type: 'error', message: 'Reconnecting... 1/5' },
      message('The report.'),
      { type: 'turn.completed', usage: {} },
    );

    expect(ADAPTERS.codex.parse(stdout, codexConfig).report).toBe(
      'The report.',
    );
  });

  it('fails on an error with no completed turn', () => {
    const stdout = events({ type: 'error', message: 'Not logged in.' });

    expect(() => ADAPTERS.codex.parse(stdout, codexConfig)).toThrow(
      'Codex ended without a report (Not logged in.).',
    );
  });

  it('fails on output without a completed turn', () => {
    expect(() =>
      ADAPTERS.codex.parse(events(message('Partial.')), codexConfig),
    ).toThrow('Codex ended without a report (no completed turn).');
  });
});

describe('failureReason', () => {
  const approvalWarning = [
    'Reading additional input from stdin.',
    '- To review requests yourself, run this turn from the TUI.',
    "- To change the thread's saved reviewer, pass `--approvals-reviewer auto-review` to `codex exec resume`.",
    '- To disable approval prompts for this and future turns, pass `--config \'approval_policy="never"\'` to `codex exec resume`.',
  ].join('\n');
  const failedTurn = JSON.stringify({
    type: 'turn.failed',
    error: {
      message:
        "The 'gpt-6.2-sol' model is not supported when using Codex with a ChatGPT account.",
    },
  });
  const reasonOf = (stdout: string, stderr: string, config = codexConfig) =>
    failureReason({ stdout, stderr }, () =>
      ADAPTERS[config.harness].parse(stdout, config),
    );

  it('gives the error the harness reports on stdout over the end of stderr', () => {
    expect(reasonOf(failedTurn, approvalWarning)).toBe(
      "Codex ended without a report (The 'gpt-6.2-sol' model is not supported when using Codex with a ChatGPT account.).",
    );
  });

  it("gives Claude Code's error result over the end of stderr", () => {
    const stdout = JSON.stringify({
      is_error: true,
      result: 'Not logged in · Please run /login',
    });

    expect(reasonOf(stdout, 'a warning', claudeConfig)).toBe(
      'Claude Code ended without a report (Not logged in · Please run /login).',
    );
  });

  it('gives the end of stderr when stdout holds no error', () => {
    const stderr = ['one', 'two', 'three', 'four'].join('\n');

    expect(reasonOf('', stderr)).toBe('two | three | four');
    expect(reasonOf('not JSON', stderr, claudeConfig)).toBe(
      'two | three | four',
    );
  });

  it('gives stderr over a general error of the adapter', () => {
    const stdout = JSON.stringify({ type: 'thread.started' });

    expect(reasonOf(stdout, 'It crashed.')).toBe('It crashed.');
  });

  it('gives stderr over a Claude Code output that has no result and reports no error', () => {
    const stdout = JSON.stringify({ subtype: 'success' });

    expect(reasonOf(stdout, 'It crashed.', claudeConfig)).toBe('It crashed.');
    expect(reasonOf(stdout, '', claudeConfig)).toBe(
      'Claude Code ended without a report (success).',
    );
  });

  it('gives the adapter general error when stderr is empty', () => {
    const stdout = JSON.stringify({ type: 'thread.started' });

    expect(reasonOf(stdout, '  \n')).toBe(
      'Codex ended without a report (no completed turn).',
    );
  });

  it('gives the end of stdout when the adapter cannot read it, and says when there is none', () => {
    expect(reasonOf('not JSON', '', claudeConfig)).toBe('not JSON');
    expect(reasonOf('', '', claudeConfig)).toBe('it printed nothing');
  });
});

describe('deniedReads', () => {
  const options = { checkouts, home: '/home/player', tmp: '/tmp', env: {} };

  it('names the home folder and the folder that holds the checkouts, never a checkout', () => {
    expect(deniedReads(options)).toEqual(['/home/player', '/workspaces']);
  });

  it('leaves out a folder inside another one', () => {
    const inHome = ['/home/player/code/ricochet-app'];

    expect(deniedReads({ ...options, checkouts: inHome })).toEqual([
      '/home/player',
    ]);
  });

  it('adds a login folder that a variable moves out of the home folder', () => {
    const env = { CODEX_HOME: '/srv/codex', XDG_CONFIG_HOME: '', LANG: 'C' };

    expect(deniedReads({ ...options, env })).toEqual([
      '/home/player',
      '/srv/codex',
      '/workspaces',
    ]);
  });

  it('names a checkout at the top of the file system itself', () => {
    expect(deniedReads({ ...options, checkouts: ['/ricochet-app'] })).toEqual([
      '/home/player',
      '/ricochet-app',
    ]);
  });

  it.each([
    ['the home folder', '/home/player/tmp', '/home/player'],
    ['the folder of the checkouts', '/workspaces/tmp', '/workspaces'],
  ])('refuses a temp folder inside %s', (_name, tmp, around) => {
    expect(() => deniedReads({ ...options, tmp })).toThrow(
      `The temp folder ${tmp} is inside ${around}, which no lens may read`,
    );
  });
});

describe('runEnv', () => {
  const root = '/workspaces/ricochet-app';
  const env = {
    // As `npm run` sets it: the repository's own folder first.
    PATH: `${root}/node_modules/.bin:/workspaces/node_modules/.bin:/usr/bin`,
    HOME: '/home/player',
    LANG: 'en_US.UTF-8',
    HTTPS_PROXY: 'http://proxy:3128',
    ANTHROPIC_API_KEY: 'a key',
    OPENAI_API_KEY: 'a key',
    CODEX_API_KEY: 'a key',
    INIT_CWD: root,
    PWD: root,
    npm_config_local_prefix: root,
    CLAUDECODE: '1',
    UNSET: undefined,
  };

  it('keeps what a harness needs to find its login and its API', () => {
    expect(runEnv(ADAPTERS.codex, env, root)).toEqual({
      PATH: '/workspaces/node_modules/.bin:/usr/bin',
      HOME: '/home/player',
      LANG: 'en_US.UTF-8',
      HTTPS_PROXY: 'http://proxy:3128',
    });
  });

  it('leaves out API keys, so a run uses the subscription login', () => {
    const kept = Object.keys(runEnv(ADAPTERS.claude, env, root));

    expect(kept.filter((name) => name.endsWith('_API_KEY'))).toEqual([]);
  });

  it('leaves out every variable that names the folder the eval runs from', () => {
    const values = Object.values(runEnv(ADAPTERS.claude, env, root));

    expect(values.filter((value) => value.includes('ricochet-app'))).toEqual(
      [],
    );
  });

  it("adds the adapter's own variables", () => {
    expect(
      runEnv(ADAPTERS.claude, env, root).CLAUDE_CODE_DISABLE_AUTO_MEMORY,
    ).toBe('1');
  });
});
