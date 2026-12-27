import { describe, expect, it } from 'vitest';

import { ShellParseError, simpleCommands } from './shellCommands.ts';

const words = (commandLine: string) =>
  simpleCommands(commandLine).map((command) => command.words);

describe('simpleCommands', () => {
  it('splits a list on its operators and newlines', () => {
    expect(words('a 1; b && c || d | e & f\ng')).toEqual([
      ['a', '1'],
      ['b'],
      ['c'],
      ['d'],
      ['e'],
      ['f'],
      ['g'],
    ]);
  });

  it('removes quotes and backslashes', () => {
    expect(words(`echo 'a b' "c \\"d\\" $X" e\\ f $'g\\nh'`)).toEqual([
      ['echo', 'a b', 'c "d" $X', 'e f', 'g\nh'],
    ]);
  });

  it('keeps operators inside quotes as text', () => {
    expect(words(`git commit -m "a; git reset --hard"`)).toEqual([
      ['git', 'commit', '-m', 'a; git reset --hard'],
    ]);
  });

  it('reads the commands of a subshell and of substitutions', () => {
    expect(
      words('(cd a && b) ; echo "$(c 1)" `d 2` <(e 3) ${F:-x}'),
    ).toEqual([
      ['cd', 'a'],
      ['b'],
      ['c', '1'],
      ['d', '2'],
      ['e', '3'],
      ['echo', '$(c 1)', '`d 2`', '$(e 3)', '${F:-x}'],
    ]);
  });

  it('drops redirections and their targets', () => {
    expect(words('a 2>&1 > out.txt b <in &>> log')).toEqual([['a', 'b']]);
  });

  it('skips comments and joins continued lines', () => {
    expect(words('a # b; c\nd \\\n e')).toEqual([['a'], ['d', 'e']]);
  });

  it("gives a heredoc's body to its command as stdin, not as commands", () => {
    const commands = simpleCommands(
      "cat <<'EOF' > f\ngit reset --hard\nEOF\nnext",
    );
    expect(commands).toEqual([
      {
        words: ['cat'],
        stdin: ['git reset --hard'],
        files: [{ path: 'f', write: true }],
      },
      { words: ['next'], stdin: [] },
    ]);
  });

  it('gives the files of redirections, and which of them it can write', () => {
    const files = (commandLine: string) =>
      simpleCommands(commandLine).map((command) => command.files);

    expect(files('a < in > out 2>> log <> both')).toEqual([
      [
        { path: 'in', write: false },
        { path: 'out', write: true },
        { path: 'log', write: true },
        { path: 'both', write: true },
      ],
    ]);
    expect(files('> out')).toEqual([[{ path: 'out', write: true }]]);
    expect(files("a 2>&1 <&- <<< 'text'")).toEqual([undefined]);
  });

  it('reads the substitutions in a heredoc whose delimiter is unquoted', () => {
    expect(words('cat <<EOF\n$(a 1)\nEOF')).toEqual([['cat'], ['a', '1']]);
    expect(words("cat <<'EOF'\n$(a 1)\nEOF")).toEqual([['cat']]);
  });

  it('reads a heredoc inside a substitution', () => {
    expect(
      words(`git commit -m "$(cat <<'EOF'\nfix: x\nEOF\n)"`),
    ).toEqual([['cat'], ['git', 'commit', '-m', "$(cat <<'EOF'\nfix: x\nEOF\n)"]]);
  });

  it('gives a here-string to its command as stdin', () => {
    expect(simpleCommands("sh <<< 'a b'")).toEqual([
      { words: ['sh'], stdin: ['a b'] },
    ]);
  });

  it('throws on a command line it cannot split', () => {
    for (const line of ["echo 'a", 'echo "a', 'echo $(a', 'echo `a', 'a >']) {
      expect(() => simpleCommands(line), line).toThrow(ShellParseError);
    }
  });
});
