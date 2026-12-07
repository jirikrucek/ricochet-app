// The Markdown format of tools/prettier/markdown.mjs, formatted through the
// repository's own Prettier config. The plugin builds on Prettier's Markdown
// printer, so an upgrade can break it (#390).

import { format, resolveConfig } from 'prettier';
import { describe, expect, it } from 'vitest';

import { findRepoRoot } from '../../checks/repoRoot.ts';

async function formatMarkdown(lines: string[]) {
  const filepath = `${findRepoRoot(import.meta.dirname)}/docs/example.md`;
  const config = await resolveConfig(filepath);
  const formatted = await format(`${lines.join('\n')}\n`, {
    ...config,
    filepath,
  });
  return formatted.trimEnd().split('\n');
}

describe('the Markdown format', () => {
  it('prints a table without padding and keeps its alignment', async () => {
    const formatted = await formatMarkdown([
      '| Name   | Left   | Center   | Right |',
      '| ------ | :----- | :------: | ----: |',
      '| x \\| y | `a\\|b` | longer cell |     |',
    ]);

    expect(formatted).toEqual([
      '| Name | Left | Center | Right |',
      '| --- | :--- | :---: | ---: |',
      '| x \\| y | `a\\|b` | longer cell | |',
    ]);
  });

  it('keeps a table inside its list item and block quote', async () => {
    const formatted = await formatMarkdown([
      '- item',
      '',
      '  | a     |',
      '  | ----- |',
      '  | b     |',
      '',
      '> | c     |',
      '> | ----- |',
      '> | d     |',
    ]);

    expect(formatted).toEqual([
      '- item',
      '',
      '  | a |',
      '  | --- |',
      '  | b |',
      '',
      '> | c |',
      '> | --- |',
      '> | d |',
    ]);
  });

  it('keeps each emphasis marker as written', async () => {
    const text = ['*one* and _two_ and in*tra*word'];

    expect(await formatMarkdown(text)).toEqual(text);
  });

  it('keeps line breaks and code blocks as written', async () => {
    const text = [
      'A line',
      'wrapped by hand.',
      '',
      '```ts',
      'const a = {b:"c"}',
      '```',
    ];

    expect(await formatMarkdown(text)).toEqual(text);
  });
});
