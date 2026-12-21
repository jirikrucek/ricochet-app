// The pure core of the duplicate passage check: passages of the repository's
// own prose that a change copies into a second file. AGENTS.md's Rules say
// to state each fact in one place and point to it; an agent that copies a
// paragraph instead leaves two copies that drift when one changes. The check
// catches verbatim copies only: a paraphrase rests on review.

/** The fewest consecutive words that count as a copied passage. */
export const MIN_WORDS = 12;

// Prose files the repository owns: the docs every agent reads. ADRs record
// history and may quote, and vendored or generated skills are rewritten by
// their tools, so neither is checked.
const OWNED_DOCS =
  /^(AGENTS|DESIGN|README)\.md$|^docs\/(guides|standards)\/.*\.md$|^\.github\/claude\/.*\.md$/;

/** Whether the check reads a tracked file, given the repo-local skills. */
export function isCheckedDoc(
  file: string,
  localSkills: ReadonlySet<string>,
): boolean {
  if (OWNED_DOCS.test(file)) return true;
  const skill = /^\.agents\/skills\/([^/]+)\/.*\.md$/.exec(file)?.[1];
  return skill !== undefined && localSkills.has(skill);
}

type Word = { word: string; line: number };

const WORD = /[\p{L}\p{N}]+(?:['’./-][\p{L}\p{N}]+)*/gu;
const FENCE = /^\s*(`{3,}|~{3,})/;

// The words of a Markdown text with their 1-based lines, lowercased, leaving
// out fenced code blocks and HTML comments, such as an exception marker.
export function wordsOf(text: string): Word[] {
  const words: Word[] = [];
  let fence: string | undefined;
  let inComment = false;
  text.split('\n').forEach((raw, index) => {
    const marker = FENCE.exec(raw)?.[1];
    if (fence !== undefined) {
      if (marker?.[0] === fence[0] && marker.length >= fence.length) {
        fence = undefined;
      }
      return;
    }
    if (marker !== undefined && !inComment) {
      fence = marker;
      return;
    }
    let line = raw;
    let prose = '';
    while (line.length > 0) {
      if (inComment) {
        const end = line.indexOf('-->');
        if (end === -1) break;
        inComment = false;
        line = line.slice(end + 3);
      } else {
        const start = line.indexOf('<!--');
        if (start === -1) {
          prose += line;
          break;
        }
        prose += `${line.slice(0, start)} `;
        inComment = true;
        line = line.slice(start + 4);
      }
    }
    for (const match of prose.toLowerCase().matchAll(WORD)) {
      words.push({ word: match[0], line: index + 1 });
    }
  });
  return words;
}

// Each run of MIN_WORDS words that two or more files hold, with those files.
export function duplicatedRuns(
  docs: ReadonlyMap<string, string>,
): Map<string, Set<string>> {
  const filesOf = new Map<string, Set<string>>();
  for (const [file, text] of docs) {
    const words = wordsOf(text).map(({ word }) => word);
    for (let start = 0; start + MIN_WORDS <= words.length; start++) {
      const run = words.slice(start, start + MIN_WORDS).join(' ');
      const files = filesOf.get(run) ?? new Set<string>();
      files.add(file);
      filesOf.set(run, files);
    }
  }
  return new Map([...filesOf].filter(([, files]) => files.size > 1));
}

/**
 * An approved copy, marked on a line of the passage as
 * `<!-- duplicate-ok: <reason>; expires YYYY-MM-DD; approved-by <name> -->`.
 * Nothing checks the approver: the code owner's review of the PR that adds
 * the marker is the approval.
 */
export type LineException = {
  file: string;
  line: number;
  reason: string;
  expires: string;
  approvedBy: string;
};

export type ExceptionProblem = { file: string; line: number; reason: string };

const MARKER = /<!--\s*duplicate-ok:(.*?)-->/g;
const MARKER_FIELDS =
  /^\s*(?<reason>[^;]*\S)\s*;\s*expires\s+(?<expires>\d{4}-\d{2}-\d{2})\s*;\s*approved-by\s+(?<approvedBy>[^;]*\S)\s*$/;

// The exception markers in a file, and the markers that don't parse or have
// expired: an exception holds until the end of its expiry day.
export function exceptionsIn(
  file: string,
  text: string,
  today: string,
): { exceptions: LineException[]; problems: ExceptionProblem[] } {
  const exceptions: LineException[] = [];
  const problems: ExceptionProblem[] = [];
  text.split('\n').forEach((content, index) => {
    for (const [, body = ''] of content.matchAll(MARKER)) {
      const line = index + 1;
      const fields = MARKER_FIELDS.exec(body)?.groups;
      if (!fields?.reason || !fields.expires || !fields.approvedBy) {
        problems.push({
          file,
          line,
          reason:
            'the exception needs `<reason>; expires YYYY-MM-DD; approved-by <name>`',
        });
      } else if (fields.expires < today) {
        problems.push({
          file,
          line,
          reason: `the exception expired on ${fields.expires}`,
        });
      } else {
        exceptions.push({
          file,
          line,
          reason: fields.reason,
          expires: fields.expires,
          approvedBy: fields.approvedBy,
        });
      }
    }
  });
  return { exceptions, problems };
}

export type CopiedPassage = {
  file: string;
  firstLine: number;
  lastLine: number;
  /** The other files that hold the passage. */
  alsoIn: string[];
  /** The passage's words, normalized. */
  text: string;
};

/**
 * The passages of the head docs that a run of MIN_WORDS words copied there
 * since the base, merged into one passage per stretch of a file. A run the
 * base already held in two files is an old copy and doesn't count, so the
 * check fails only on copies a change adds. A passage that holds an
 * exception's line doesn't count either.
 */
export function findCopiedPassages(
  head: ReadonlyMap<string, string>,
  base: ReadonlyMap<string, string>,
  exceptions: readonly LineException[] = [],
): CopiedPassage[] {
  const baseRuns = duplicatedRuns(base);
  const headRuns = duplicatedRuns(head);
  const passages: CopiedPassage[] = [];
  for (const [file, text] of head) {
    const words = wordsOf(text);
    let open: { start: number; end: number; alsoIn: Set<string> } | undefined;
    const close = () => {
      if (!open) return;
      const firstLine = words[open.start]!.line;
      const lastLine = words[open.end + MIN_WORDS - 1]!.line;
      const excused = exceptions.some(
        (exception) =>
          exception.file === file &&
          exception.line >= firstLine &&
          exception.line <= lastLine,
      );
      if (!excused) {
        passages.push({
          file,
          firstLine,
          lastLine,
          alsoIn: [...open.alsoIn].sort(),
          text: words
            .slice(open.start, open.end + MIN_WORDS)
            .map(({ word }) => word)
            .join(' '),
        });
      }
      open = undefined;
    };
    for (let start = 0; start + MIN_WORDS <= words.length; start++) {
      const run = words
        .slice(start, start + MIN_WORDS)
        .map(({ word }) => word)
        .join(' ');
      const files = headRuns.get(run);
      if (!files || baseRuns.has(run)) {
        close();
        continue;
      }
      open ??= { start, end: start, alsoIn: new Set() };
      open.end = start;
      for (const other of files) if (other !== file) open.alsoIn.add(other);
    }
    close();
  }
  return passages.sort(
    (a, b) => a.file.localeCompare(b.file) || a.firstLine - b.firstLine,
  );
}
