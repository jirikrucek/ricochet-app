// Reads skill-scanner's JSON report for scanSkills.ts.
import { z } from 'zod';

const reportSchema = z.object({
  results: z.array(
    z.object({
      skill_path: z.string(),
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
 * The report's findings. Throws when a folder in `skills` has no result, since
 * the scanner skips a folder whose skill file isn't named `SKILL.md`.
 */
export function readFindings(
  json: string,
  folder: string,
  skills: string[],
): SkillFinding[] {
  const { results } = reportSchema.parse(JSON.parse(json));
  const scanned = results.map(({ skill_path }) => skill_path.split('/').at(-1));
  const missing = skills.filter((skill) => !scanned.includes(skill));
  if (skills.length === 0 || missing.length > 0) {
    throw new Error(`Skills not scanned: ${missing.join(', ') || 'all'}`);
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
 * A finding on one line, for a pull request body. It holds no text of the
 * skill, which may be an instruction to an agent that reads the body, and a
 * file name keeps only characters that can't format it.
 */
export function toLine({ severity, rule, location }: SkillFinding): string {
  const safe = location.replaceAll(/[^\w./!:-]/g, '?').slice(0, 200);
  return `${severity} ${rule} ${safe}`;
}

/**
 * A finding with the text it is about, for the log. The `| ` keeps a line of
 * that text from being read as a GitHub workflow command.
 */
export function toLogEntry(finding: SkillFinding): string {
  const quote = `${finding.title}\n${finding.snippet}`
    .split(/[\r\n]+/)
    .filter((line) => line.trim() !== '')
    .map((line) => `  | ${line}`);
  return [toLine(finding), ...quote].join('\n');
}
