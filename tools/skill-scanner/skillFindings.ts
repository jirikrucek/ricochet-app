// Reads skill-scanner's JSON report for scanSkills.ts.
import { z } from 'zod';

const reportSchema = z.object({
  results: z.array(
    z.object({
      skill_path: z.string(),
      // The scanner's checks that crashed on this skill.
      analyzers_failed: z.array(z.unknown()).default([]),
      findings: z.array(
        z.object({
          severity: z.string(),
          rule_id: z.string(),
          title: z.string(),
          file_path: z.string().nullish(),
          line_number: z.number().int().nullish(),
          snippet: z.string().nullish(),
        }),
      ),
    }),
  ),
});

export interface SkillFinding {
  severity: string;
  rule: string;
  /** The file from the repository's root, with its line when there is one. */
  location: string;
  title: string;
  snippet: string;
}

const FAILING = ['CRITICAL', 'HIGH'];

export function failsScan({ severity }: SkillFinding): boolean {
  return FAILING.includes(severity);
}

/**
 * The report's findings. Throws when the scan was partial: a check crashed on a
 * skill, or a folder or link in `skills` has no result, since the scanner skips
 * one whose skill file isn't named `SKILL.md` and a link that leads nowhere.
 */
export function readFindings(
  json: string,
  folder: string,
  skills: string[],
): SkillFinding[] {
  const { results } = reportSchema.parse(JSON.parse(json));
  // The whole path in the container, so a skill nested in another one can't
  // pass for a skipped skill of the same name.
  const scanned = results.map(({ skill_path }) =>
    skill_path.replace(/^\/skills\//, ''),
  );
  const missing = skills.filter((skill) => !scanned.includes(skill));
  if (skills.length === 0 || missing.length > 0) {
    throw new Error(`Skills not scanned: ${missing.join(', ') || 'all'}`);
  }
  const partial = scanned.filter(
    (_, index) => results[index].analyzers_failed.length > 0,
  );
  if (partial.length > 0) {
    throw new Error(`Skills scanned in part: ${partial.join(', ')}`);
  }
  return results.flatMap(({ findings }, index) =>
    findings.map((finding) => ({
      severity: finding.severity,
      rule: finding.rule_id,
      location:
        [folder, scanned[index], finding.file_path].filter(Boolean).join('/') +
        (finding.line_number ? `:${finding.line_number}` : ''),
      title: finding.title,
      snippet: finding.snippet ?? '',
    })),
  );
}

/**
 * A finding on one line, for a pull request body. Of the skill it holds only
 * the file's path, without the characters that could format the body: the
 * skill's text may be an instruction to an agent that reads it.
 */
export function toLine({ severity, rule, location }: SkillFinding): string {
  const safe = location.replaceAll(/[^\w./!:-]/g, '?').slice(0, 200);
  return `${severity} ${rule} ${safe}`;
}

/**
 * A finding with the text it is about, for the log. GitHub runs a line that
 * starts with `::` or holds `##[` as a workflow command, and a control character
 * can hide other lines in a terminal. So each line starts with `| `, `##[` is
 * broken up and control characters are removed.
 */
export function toLogEntry(finding: SkillFinding): string {
  const quote = `${finding.title}\n${finding.snippet}`
    .split(/[\r\n]+/)
    .filter((line) => line.trim() !== '')
    .map((line) => line.replaceAll(/[\p{Cc}\p{Cf}]/gu, ' '))
    .map((line) => `  | ${line.replaceAll('##[', '## [')}`);
  return [toLine(finding), ...quote].join('\n');
}
