// A small reader of Bash command lines for the block-merge-and-discard hook
// (docs/guides/hooks-guide.md). It splits a command line into its simple
// commands as the shell would, with quotes removed, so a rule can look at each
// command's words. It reads lists (`;`, `&&`, `||`, `|`, `&`, newlines),
// subshells, quotes, backslashes, comments, redirections, heredocs, and the
// commands inside `$(…)`, backticks and `<(…)`. It expands no variable, alias
// or glob: `$X` stays the text `$X`.

/** A file a redirection names, and whether the redirection can write it. */
type RedirectedFile = { path: string; write: boolean };

/**
 * A simple command: its words, quotes removed, the text it reads on stdin
 * from a heredoc or a here-string, and the files its redirections name, when
 * it has any.
 */
export type SimpleCommand = {
  words: string[];
  stdin: string[];
  files?: RedirectedFile[];
};

/** A command line the reader can't split, such as one with an open quote. */
export class ShellParseError extends Error {}

type Heredoc = {
  delimiter: string;
  stripTabs: boolean;
  expand: boolean;
  command: SimpleCommand;
};

const LIST_OPERATOR = new Set([';', '&', '|']);
const WORD_END = new Set([' ', '\t', '\n', ';', '&', '|', '(', ')']);
const REDIRECTION = /(\d*)(<<<|<<-|<<|&>>|&>|>>|>&|<&|<>|>\||>|<)/y;

class Scanner {
  pos = 0;
  private current: SimpleCommand = { words: [], stdin: [] };
  private pending: Heredoc[] = [];

  private readonly src: string;
  private readonly out: SimpleCommand[];

  // Fields set in the body, since Node's type stripping, which runs the hook,
  // rejects TypeScript parameter properties.
  constructor(src: string, out: SimpleCommand[]) {
    this.src = src;
    this.out = out;
  }

  private peek(offset = 0) {
    return this.src[this.pos + offset] ?? '';
  }

  private endCommand() {
    if (this.current.words.length > 0 || this.current.files) {
      this.out.push(this.current);
    }
    this.current = { words: [], stdin: [] };
  }

  /**
   * Reads commands up to the end, or, with `untilParen`, up to the `)` that
   * closes a `$(` or `<(` and past it.
   */
  parse(untilParen: boolean) {
    let depth = 0;
    while (this.pos < this.src.length) {
      const c = this.peek();
      if (c === ' ' || c === '\t') {
        this.pos++;
      } else if (c === '\\' && this.peek(1) === '\n') {
        this.pos += 2;
      } else if (c === '#') {
        while (this.pos < this.src.length && this.peek() !== '\n') this.pos++;
      } else if (c === '\n') {
        this.pos++;
        this.endCommand();
        this.readHeredocs();
      } else if (c === '(') {
        this.pos++;
        this.endCommand();
        depth++;
      } else if (c === ')') {
        this.pos++;
        this.endCommand();
        if (untilParen && depth === 0) return;
        depth--;
      } else if (LIST_OPERATOR.has(c) && !(c === '&' && this.peek(1) === '>')) {
        while (LIST_OPERATOR.has(this.peek())) this.pos++;
        this.endCommand();
      } else if (!this.redirection()) {
        this.current.words.push(this.word());
      }
    }
    if (untilParen) throw new ShellParseError('a `$(` has no closing `)`');
    this.endCommand();
    this.readHeredocs();
  }

  // Reads a redirection and its target, which is not a word of the command
  // but, unless it is a heredoc, a here-string or a file descriptor, a file
  // of it. A heredoc's body is read at the end of its line.
  private redirection() {
    REDIRECTION.lastIndex = this.pos;
    const match = REDIRECTION.exec(this.src);
    if (!match) return false;
    const [all, fd, op] = match;
    if (!fd && (op === '<' || op === '>') && this.peek(1) === '(') return false;
    this.pos += all.length;
    while (this.peek() === ' ' || this.peek() === '\t') this.pos++;
    if (this.pos >= this.src.length || WORD_END.has(this.peek())) {
      throw new ShellParseError(`a \`${op}\` has no target`);
    }
    const start = this.pos;
    const target = this.word();
    if (op === '<<' || op === '<<-') {
      this.pending.push({
        delimiter: target,
        stripTabs: op === '<<-',
        expand: !/['"\\]/.test(this.src.slice(start, this.pos)),
        command: this.current,
      });
    } else if (op === '<<<') {
      this.current.stdin.push(target);
    } else if (!(op.endsWith('&') && /^(\d+-?|-)$/.test(target))) {
      (this.current.files ??= []).push({
        path: target,
        write: !op.startsWith('<') || op === '<>',
      });
    }
    return true;
  }

  private readHeredocs() {
    for (const heredoc of this.pending) {
      const lines: string[] = [];
      while (this.pos < this.src.length) {
        const newline = this.src.indexOf('\n', this.pos);
        const end = newline === -1 ? this.src.length : newline;
        let line = this.src.slice(this.pos, end);
        this.pos = end + 1;
        if (heredoc.stripTabs) line = line.replace(/^\t+/, '');
        if (line === heredoc.delimiter) break;
        lines.push(line);
      }
      this.pos = Math.min(this.pos, this.src.length);
      const body = lines.join('\n');
      heredoc.command.stdin.push(
        heredoc.expand ? new Scanner(body, this.out).doubleQuoted(false) : body,
      );
    }
    this.pending = [];
  }

  private word() {
    let text = '';
    while (this.pos < this.src.length) {
      const c = this.peek();
      const next = this.peek(1);
      if (WORD_END.has(c)) break;
      if (c === '<' || c === '>') {
        if (next !== '(') break;
        this.pos += 2;
        text += this.substitution();
      } else if (c === "'") {
        const end = this.src.indexOf("'", this.pos + 1);
        if (end === -1) throw new ShellParseError("a `'` has no closing `'`");
        text += this.src.slice(this.pos + 1, end);
        this.pos = end + 1;
      } else if (c === '$' && next === "'") {
        this.pos += 2;
        text += this.ansiQuoted();
      } else if (c === '"') {
        this.pos++;
        text += this.doubleQuoted(true);
      } else if (c === '\\') {
        if (next !== '\n') text += next;
        this.pos += 2;
      } else {
        text += this.expansion();
      }
    }
    return text;
  }

  // One character, or the `$(…)`, `${…}` or backtick expansion it starts,
  // as the text the word keeps. A command substitution's commands go to the
  // output.
  private expansion() {
    const c = this.peek();
    const next = this.peek(1);
    if (c === '$' && next === '(') {
      this.pos += 2;
      return this.substitution();
    }
    if (c === '$' && next === '{') return this.braced();
    if (c === '`') {
      this.pos++;
      return this.backticks();
    }
    this.pos++;
    return c;
  }

  /**
   * Reads a double-quoted string after its opening quote, up to its closing
   * quote, or, without `closed`, up to the end, as for a heredoc's body.
   */
  doubleQuoted(closed: boolean) {
    let text = '';
    while (this.pos < this.src.length) {
      const c = this.peek();
      const next = this.peek(1);
      if (closed && c === '"') {
        this.pos++;
        return text;
      }
      if (c === '\\' && next !== '' && '$`"\\\n'.includes(next)) {
        if (next !== '\n') text += next;
        this.pos += 2;
      } else {
        text += this.expansion();
      }
    }
    if (closed) throw new ShellParseError('a `"` has no closing `"`');
    return text;
  }

  private ansiQuoted() {
    const escapes: Record<string, string> = { n: '\n', t: '\t', r: '\r' };
    let text = '';
    while (this.pos < this.src.length) {
      const c = this.peek();
      if (c === "'") {
        this.pos++;
        return text;
      }
      if (c === '\\') {
        const next = this.peek(1);
        text += escapes[next] ?? next;
        this.pos += 2;
      } else {
        text += c;
        this.pos++;
      }
    }
    throw new ShellParseError("a `$'` has no closing `'`");
  }

  private substitution() {
    const inner = new Scanner(this.src, this.out);
    inner.pos = this.pos;
    inner.parse(true);
    const text = this.src.slice(this.pos, inner.pos - 1);
    this.pos = inner.pos;
    return `$(${text})`;
  }

  private backticks() {
    let inner = '';
    while (this.pos < this.src.length && this.peek() !== '`') {
      if (this.peek() === '\\' && '`$\\'.includes(this.peek(1))) {
        inner += this.peek(1);
        this.pos += 2;
      } else {
        inner += this.peek();
        this.pos++;
      }
    }
    if (this.pos >= this.src.length) {
      throw new ShellParseError('a backtick has no closing backtick');
    }
    this.pos++;
    new Scanner(inner, this.out).parse(false);
    return `\`${inner}\``;
  }

  // Reads a `${…}` expansion as text, and the substitutions inside it, as in
  // `${X:-$(cmd)}`, as commands.
  private braced() {
    const start = this.pos;
    this.pos += 2;
    let depth = 1;
    while (this.pos < this.src.length) {
      const c = this.peek();
      const next = this.peek(1);
      if (c === '}' && --depth === 0) {
        this.pos++;
        return this.src.slice(start, this.pos);
      }
      if ((c === '$' && (next === '(' || next === '{')) || c === '`') {
        this.expansion();
      } else {
        if (c === '{') depth++;
        this.pos++;
      }
    }
    throw new ShellParseError('a `${` has no closing `}`');
  }
}

/**
 * The simple commands of a Bash command line, in the order the reader meets
 * them, the commands inside a substitution included. Throws ShellParseError
 * when it can't split the line.
 */
export function simpleCommands(commandLine: string): SimpleCommand[] {
  const out: SimpleCommand[] = [];
  new Scanner(commandLine, out).parse(false);
  return out;
}
