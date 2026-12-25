// The pure core of the doc reference check: the references in a document
// that point at nothing. The docs and harness checks feed it the
// repository's docs, skills and specs. Agents copy and move these files, and a reference
// left pointing at a moved file or a removed skill sends the next agent to
// nothing.

import path from 'node:path';

/** Which kinds of reference to check in a document. */
export type ReferenceKinds = {
  /** Relative Markdown links, `[text](path)`. */
  links: boolean;
  /** Skills, named as `/skill-name` or as "the `skill-name` skill". */
  skills: boolean;
  /**
   * Paths in backticks, such as `docs/guides/testing-guide.md`,
   * `../references/x.md` or a skill's own `references/x.md`: `all` checks
   * files and folders, `files` only files (with an extension), for docs
   * whose folders are often examples.
   */
  paths: 'all' | 'files' | false;
};

export type Repository = {
  /** Whether a path, relative to the repository root, exists. */
  exists: (relativePath: string) => boolean;
  /**
   * Whether a path that doesn't exist for the check is on disk all the same,
   * because git doesn't track it yet. Optional: a repository that can't tell
   * leaves every missing path as missing.
   */
  untracked?: (relativePath: string) => boolean;
  /**
   * The anchors of the headings in a Markdown file, relative to the
   * repository root, as `headingAnchors` makes them; undefined for a path
   * that isn't a Markdown file, so a link into it has no anchor to check.
   */
  anchors: (relativePath: string) => ReadonlySet<string> | undefined;
  /** The names of the installed skills. */
  skills: ReadonlySet<string>;
};

export type BrokenReference = {
  file: string;
  line: number;
  reference: string;
  reason: string;
  /** For a link or path, where it resolves, relative to the root. */
  resolved?: string;
};

/**
 * A broken reference allowed on purpose, in a file this repository can't
 * fix in place, such as a vendored skill that `skills update` overwrites.
 */
export type Exception = {
  file: string;
  reference: string;
  reason: string;
  /** The day after which the exception fails the check, `YYYY-MM-DD`. */
  expires: string;
  approvedBy: string;
};

// Current root folders whose paths a doc can name from the repository root.
const REPOSITORY_FOLDERS = [
  '.agents/',
  '.claude/',
  '.github/',
  'checks/',
  'docs/',
  'evals/',
  'glossary/',
  'openspec/',
  'public/',
  'src/',
  'supabase/',
  'tests/',
  'tools/',
];

const RETIRED_ROOTS = [
  { folder: 'apps/', reason: 'the SPA moved to src/ in ADR 0007' },
  {
    folder: 'packages/',
    reason: 'ADR 0007 consolidated the npm workspaces into one package',
  },
];

export const isAdr = (file: string) =>
  /^docs\/adr\/ADR\d{4}-[^/]+\.md$/.test(file);

// Words written as `/word` that name no skill, with the reason.
export const NOT_SKILLS: ReadonlyMap<string, string> = new Map([
  ['tmp', 'the OS temp directory, in the handoff and architecture skills'],
  ['settings', 'an example app route, in the prototype skill'],
  ['clear', 'a built-in agent command'],
  ['compact', 'a built-in agent command'],
  ['hooks', 'a built-in agent command'],
]);

/** The cells of a Markdown table row, trimmed; an escaped `\\|` stays. */
export const cellsOf = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim());

/** The text with fenced code blocks blanked out, keeping the line numbers. */
export function withoutCodeBlocks(text: string) {
  // A fence may be indented (inside a list item) and longer than three
  // characters (to hold a shorter fence); it closes on a fence of the same
  // character, at least as long, with nothing after it.
  let open: { char: string; length: number } | undefined;
  return text
    .split('\n')
    .map((line) => {
      const fence = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
      if (!open) {
        if (!fence) return line;
        open = { char: fence[1][0], length: fence[1].length };
        return '';
      }
      if (
        fence &&
        fence[1][0] === open.char &&
        fence[1].length >= open.length &&
        !fence[2].trim()
      ) {
        open = undefined;
      }
      return '';
    })
    .join('\n');
}

function lineOf(text: string, index: number) {
  return text.slice(0, index).split('\n').length;
}

// Inline links, `[text](path)`, and the definitions of reference-style
// links, `[label]: path` at the start of a line.
function linkTargets(text: string, file: string) {
  return [
    ...text.matchAll(/\]\(([^)\s]+)\)|^ {0,3}\[[^\]]+\]:[ \t]*(\S+)/gm),
  ].flatMap((match) => {
    const reference = match[1] ?? match[2];
    const hash = reference.indexOf('#');
    const target = hash < 0 ? reference : reference.slice(0, hash);
    const anchor = hash < 0 ? undefined : reference.slice(hash + 1);
    // URLs (https:, mailto:), anchors within the page and <placeholders>.
    if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) return [];
    if (target.startsWith('<')) return [];
    const resolved = target.startsWith('/')
      ? target.slice(1)
      : path.posix.join(path.posix.dirname(file), decodeURI(target));
    return [
      {
        index: match.index,
        reference,
        resolved,
        anchor,
      },
    ];
  });
}

function skillNames(text: string) {
  // A whole backticked token (`/pr`), a word after whitespace (run /pr),
  // not part of a path (`package.json`/build-tool) or a regex (/status of/),
  // or "the `pr` skill".
  return [
    ...text.matchAll(
      /(?<=`)\/([a-z][a-z0-9-]*)(?=`)|(?<=^|\s)\/([a-z][a-z0-9-]*)(?=[\s),.;:]|$)|`([a-z][a-z0-9-]*)` skill\b/gm,
    ),
  ].map((match) => ({
    index: match.index,
    name: match[1] ?? match[2] ?? match[3],
    reference: match[0],
  }));
}

// Backticked tokens that can be paths, without a line number or an anchor
// (`src/main.tsx:12`, `x.md#part`), leaving out placeholders and globs, such
// as `openspec/changes/<name>/`.
function backtickedTargets(text: string) {
  return [...text.matchAll(/`([^`\s]+)`/g)].flatMap((match) => {
    const target = match[1].replace(/[:#].*$/, '');
    if (/[<>*{}$[\]]/.test(target)) return [];
    return [{ index: match.index, reference: match[1], target }];
  });
}

// A path that resolves from the document's folder.
const isRelativePath = (target: string) =>
  target.startsWith('../') || target.startsWith('references/');

function pathTargets(text: string, file: string, scope: 'all' | 'files') {
  return backtickedTargets(text).flatMap(({ index, reference, target }) => {
    const relative = isRelativePath(target);
    const resolved = relative
      ? path.posix.join(path.posix.dirname(file), target)
      : target.replace(/^\//, '');
    const retired = RETIRED_ROOTS.find(({ folder }) =>
      resolved.startsWith(folder),
    );
    if (!retired) {
      if (
        !relative &&
        !REPOSITORY_FOLDERS.some((f) => resolved.startsWith(f))
      ) {
        return [];
      }
      // A file has an extension, a folder a trailing /; anything else, such
      // as the GitHub Action `supabase/setup-cli`, is no path.
      const isFile = /\.[a-z0-9]+$/i.test(target);
      if (!isFile && !(scope === 'all' && target.endsWith('/'))) return [];
    }
    return [{ index, reference, resolved, retired }];
  });
}

// An anchor as GitHub matches it: percent-decoded, and lowercase, because
// GitHub's own anchors are.
function decodeAnchor(anchor: string) {
  try {
    return decodeURIComponent(anchor).toLowerCase();
  } catch {
    return anchor.toLowerCase();
  }
}

/**
 * The anchors GitHub gives the headings of a Markdown document: ATX
 * headings outside code blocks, with their inline formatting dropped, then
 * lowercased, stripped of punctuation and joined by hyphens. A repeated
 * heading gets `-1`, `-2` and so on, as on GitHub. Setext headings
 * (underlined) and explicit `<a id>` anchors aren't read.
 */
export function headingAnchors(text: string): Set<string> {
  const seen = new Map<string, number>();
  const anchors = new Set<string>();
  for (const line of withoutCodeBlocks(text).split('\n')) {
    const heading = line.trimEnd().match(/^ {0,3}#{1,6}[ \t]+(.+)$/);
    if (!heading) continue;
    // A heading's text is trimmed before its punctuation goes: GitHub keeps
    // the hyphen of a leading emoji (`## 🚀 Launch` is `#-launch`).
    let text = heading[1]
      .replace(/\s#+$/, '')
      .trimEnd()
      // An image or a link keeps only its text.
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1');
    // Drop HTML tags until none is left: removing one can join the text
    // around it into another (`<<b>b>`).
    for (let before = ''; before !== text;) {
      before = text;
      text = text.replace(/<[^>]*>/g, '');
    }
    const slug = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
      .replace(/\s/g, '-');
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    anchors.add(count === 0 ? slug : `${slug}-${count}`);
  }
  return anchors;
}

/** The references in a document that point at nothing. */
export function findBrokenReferences(
  document: { file: string; text: string; kinds: ReferenceKinds },
  repository: Repository,
): BrokenReference[] {
  const { file, kinds } = document;
  const text = withoutCodeBlocks(document.text);
  const broken: BrokenReference[] = [];
  const report = (
    index: number,
    reference: string,
    reason: string,
    resolved?: string,
  ) =>
    broken.push({
      file,
      line: lineOf(text, index),
      reference,
      reason,
      ...(resolved && { resolved }),
    });

  const missing = (what: string, resolved: string) =>
    repository.untracked?.(resolved)
      ? `${resolved} is untracked: stage it with git add, since the check reads the files git tracks`
      : `no ${what} at ${resolved}`;

  if (kinds.links) {
    for (const { index, reference, resolved, anchor } of linkTargets(
      text,
      file,
    )) {
      if (!repository.exists(resolved)) {
        report(index, reference, missing('file', resolved), resolved);
        continue;
      }
      if (!anchor) continue;
      const anchors = repository.anchors(resolved);
      if (anchors && !anchors.has(decodeAnchor(anchor))) {
        report(
          index,
          reference,
          `no heading with the anchor #${anchor} in ${resolved}`,
          resolved,
        );
      }
    }
  }

  if (kinds.skills) {
    for (const { index, name, reference } of skillNames(text)) {
      if (repository.skills.has(name) || NOT_SKILLS.has(name)) continue;
      report(
        index,
        reference,
        `no skill named ${name} in .agents/skills/; if /${name} is not a skill, add it to NOT_SKILLS in checks/docReferences.ts`,
      );
    }
  }

  const supersededAdr =
    isAdr(file) &&
    /^# ADR [^\r\n]+\r?\n\r?\n- Status: Superseded by \S/.test(text);
  if (kinds.paths && !supersededAdr) {
    for (const { index, reference, resolved, retired } of pathTargets(
      text,
      file,
      kinds.paths,
    )) {
      if (retired) {
        report(
          index,
          reference,
          `retired root ${retired.folder}: ${retired.reason}`,
          resolved,
        );
      } else if (!repository.exists(resolved)) {
        report(index, reference, missing('file or folder', resolved), resolved);
      }
    }
  }

  return broken;
}

/** The YAML of a document's frontmatter; empty when it has none. */
export const frontmatterOf = (text: string) =>
  text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';

/**
 * The skills this repository writes: those not vendored (in
 * `skills-lock.json`) and not generated by OpenSpec (`author: openspec` in
 * the frontmatter). `skills` maps each installed skill's name to its
 * SKILL.md text.
 */
export function repoLocalSkills(
  skills: ReadonlyMap<string, string>,
  vendored: ReadonlySet<string>,
): Set<string> {
  const generatedByOpenSpec = (text: string) =>
    /^\s*author:\s*["']?openspec["']?\s*$/m.test(frontmatterOf(text));
  return new Set(
    [...skills]
      .filter(
        ([name, text]) => !vendored.has(name) && !generatedByOpenSpec(text),
      )
      .map(([name]) => name),
  );
}

// Repo-local skills whose name doesn't start with one of the verbs: the
// harness standard's naming rule. Verbs end at the name's first hyphen.
export function skillsNotVerbFirst(
  localSkills: Iterable<string>,
  verbs: ReadonlySet<string>,
): string[] {
  return [...localSkills]
    .filter((name) => !verbs.has(name.split('-')[0]))
    .sort();
}

type RepositoryFiles = Pick<Repository, 'exists'>;

// Backticked paths from the repository root that exist, such as `AGENTS.md`,
// `/AGENTS.md` or `checks/`, in any top-level folder: pathTargets counts only the folders
// a doc usually names. A relative path is pathTargets' job, and a word with
// no / or extension, such as `src`, is no path. A file of the skill's own
// with the same name, such as its `agents/openai.yaml`, is no root path.
function rootTargets(text: string, file: string, repository: RepositoryFiles) {
  return backtickedTargets(text).flatMap(({ index, reference, target }) => {
    // A leading / names the root too: `/AGENTS.md`, as in a link.
    const fromRoot = target.replace(/^\//, '');
    if (isRelativePath(fromRoot) || !/\/|\.[a-z0-9]+$/i.test(fromRoot)) {
      return [];
    }
    const own = path.posix.join(path.posix.dirname(file), fromRoot);
    if (!repository.exists(fromRoot) || repository.exists(own)) return [];
    return [{ index, reference, resolved: fromRoot }];
  });
}

// Backticked paths that start with ./, resolved from the document's folder,
// such as `./../../../AGENTS.md`. Only the outside check reads them: other
// skills name `./` paths as examples of a command's arguments.
function dotRelativeTargets(text: string, file: string) {
  return backtickedTargets(text).flatMap(({ index, reference, target }) =>
    target.startsWith('./')
      ? [
          {
            index,
            reference,
            resolved: path.posix.join(path.posix.dirname(file), target),
          },
        ]
      : [],
  );
}

/**
 * The links and backticked paths in a skill's document that resolve outside
 * the skill's folder, `.agents/skills/<name>/`. A repo-local skill keeps
 * them inside, so it reads the same in any repository (the harness
 * standard).
 */
export function findOutsideReferences(
  document: { file: string; text: string },
  repository: RepositoryFiles,
): BrokenReference[] {
  const { file } = document;
  const skill = skillOf(file);
  if (!skill) return [];
  const folder = `.agents/skills/${skill}/`;
  // The folder itself, and its copy behind the .claude/skills/ symlink.
  const isInside = (resolved: string) =>
    [folder, `.claude/skills/${skill}/`].some((inside) =>
      `${path.posix.normalize(resolved)}/`.startsWith(inside),
    );
  const text = withoutCodeBlocks(document.text);
  // pathTargets and rootTargets can both find the same backticked path:
  // keep one per position.
  const byIndex = new Map(
    [
      ...linkTargets(text, file),
      ...pathTargets(text, file, 'all'),
      ...rootTargets(text, file, repository),
      ...dotRelativeTargets(text, file),
    ]
      .filter(({ resolved }) => !isInside(resolved))
      .map((target) => [target.index, target]),
  );
  return [...byIndex.values()]
    .sort((a, b) => a.index - b.index)
    .map(({ index, reference, resolved }) => ({
      file,
      line: lineOf(text, index),
      reference,
      reason: `leaves the skill's folder ${folder} for ${resolved}`,
      resolved,
    }));
}

/**
 * The exempt skills whose exemption no longer applies: no repo-local skill
 * has the name, or the skill has no outside reference left.
 */
export function staleExemptions(
  exempt: Iterable<string>,
  localSkills: ReadonlySet<string>,
  outside: readonly BrokenReference[],
): { skill: string; why: string }[] {
  return [...exempt].flatMap((skill) => {
    if (!localSkills.has(skill)) {
      return [{ skill, why: 'no such repo-local skill' }];
    }
    if (!outside.some(({ file }) => skillOf(file) === skill)) {
      return [{ skill, why: 'it references nothing outside its folder' }];
    }
    return [];
  });
}

/** The skill a file belongs to, for a file in `.agents/skills/<name>/`. */
export function skillOf(file: string) {
  return file.match(/^\.agents\/skills\/([^/]+)\//)?.[1];
}

/**
 * The broken references no exception allows, and the exceptions that no
 * longer apply: expired by `today` (`YYYY-MM-DD`), or matching no broken
 * reference, so they can be deleted.
 */
export function applyExceptions(
  broken: BrokenReference[],
  exceptions: readonly Exception[],
  today: string,
): {
  broken: BrokenReference[];
  stale: { exception: Exception; why: string }[];
} {
  const matches = (exception: Exception, reference: BrokenReference) =>
    exception.file === reference.file &&
    exception.reference === reference.reference;
  const active = exceptions.filter((exception) => exception.expires >= today);
  return {
    broken: broken.filter(
      (reference) => !active.some((exception) => matches(exception, reference)),
    ),
    stale: exceptions.flatMap((exception) => {
      if (exception.expires < today) {
        return [{ exception, why: `expired on ${exception.expires}` }];
      }
      if (!broken.some((reference) => matches(exception, reference))) {
        return [{ exception, why: 'the reference is fixed or gone' }];
      }
      return [];
    }),
  };
}
