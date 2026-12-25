// The prompt of the review lens eval (docs/guides/evals-guide.md): what step 2
// of .agents/skills/assess-through-lenses/SKILL.md says each lens's prompt
// carries, built from that skill's own text, so the eval tests what a real
// dispatch sends.

/** The lens the eval covers, as the lens table of its calling skill names it. */
export const LENS = 'Quality';

/** The skill whose lens table names LENS, from the repository root. */
export const LENS_TABLE_SKILL = '.agents/skills/assess-code-health/SKILL.md';

/** The skill that holds the brief, from the repository root. */
export const BRIEF_SKILL = '.agents/skills/assess-through-lenses/SKILL.md';

/**
 * The brief each lens's prompt carries, from the text of BRIEF_SKILL. Throws
 * when the skill no longer holds it in this form, so an edit that moves the
 * brief fails the eval instead of running it on a stale copy.
 */
export function briefOf(skill: string): string {
  const brief = /^- The brief: "(.+)"$/m.exec(skill)?.[1];
  if (!brief) {
    throw new Error(
      `${BRIEF_SKILL} has no line \`- The brief: "..."\` to build the prompt from.`,
    );
  }
  return brief;
}

/**
 * The skill a lens runs, from the lens table in the text of
 * LENS_TABLE_SKILL: the backticked name in the lens's row.
 */
export function lensSkill(skill: string, lens: string): string {
  for (const line of skill.split('\n')) {
    const [, name, cell] = line.split('|').map((part) => part.trim());
    if (name !== lens) continue;
    const lensSkillName = /^`([^`]+)`$/.exec(cell ?? '')?.[1];
    if (lensSkillName) return lensSkillName;
  }
  throw new Error(
    `${LENS_TABLE_SKILL} has no lens table row for the ${lens} lens.`,
  );
}

export type PromptParts = {
  brief: string;
  /** The lens skill to invoke. */
  skill: string;
  /** The SHA the diff command starts from. */
  base: string;
  /** What `git log --oneline <base>..HEAD` prints. */
  commits: string;
};

const fenced = (language: string, text: string) =>
  ['```' + language, text, '```'].join('\n');

/**
 * The prompt of one run. A checkout holds its case as one commit on the base,
 * with nothing uncommitted, so the new-file list is always empty. The last
 * paragraph is the eval's own: it asks for the findings as JSON, which the
 * grader reads, and is the one part a real dispatch does not send.
 */
export function buildPrompt({ brief, skill, base, commits }: PromptParts) {
  return [
    'Assess the diff between `HEAD` and the base below.',
    `Diff:\n\n${fenced('bash', `git diff ${base}`)}`,
    `New files:\n\n${fenced('text', '(none)')}`,
    `Commits:\n\n${fenced('text', commits)}`,
    `Invoke the skill \`${skill}\` and apply it to the diff.`,
    brief,
    [
      'End your report with one fenced `json` block that lists every finding of the report, and write nothing after it:',
      fenced(
        'json',
        '{"findings": [{"file": "<path from the repository root>", "line": <line in the new version of the file>, "severity": "<critical, important or suggestion>", "issue": "<the issue in one sentence>"}]}',
      ),
      'A report with no findings ends with `{"findings": []}`.',
    ].join('\n\n'),
  ].join('\n\n');
}
