// `npm run skills:scan` scans the agent skills with skill-scanner in Docker
// (docs/guides/dependencies-guide.md, Skill scanner). Exits 0 when nothing
// fails the scan, 1 when a finding does, and 2 when the scan couldn't run.
//
// Usage: npm run skills:scan -- [--findings <file>] [<folder of skills>]
// --findings writes the findings that fail the scan to a file, one per line,
// empty when there are none, and writes no file when the scan couldn't run.
import { spawnSync } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

import {
  failsScan,
  readFindings,
  toLine,
  toLogEntry,
} from './skillFindings.ts';

const IMAGE = 'ricochet-skill-scanner';

function docker(args: string[]): { status: number | null; stdout: string } {
  const { error, status, stdout } = spawnSync('docker', args, {
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  if (error) throw error;
  return { status, stdout };
}

function scan(folder: string) {
  const skills = readdirSync(folder, { withFileTypes: true })
    // Not isDirectory(), which would leave out a linked skill.
    .filter((entry) => !entry.isFile())
    .map(({ name }) => name);
  if (docker(['build', '-q', '-t', IMAGE, import.meta.dirname]).status !== 0) {
    throw new Error('The scanner image did not build');
  }
  const { status, stdout } = docker([
    ...['run', '--rm', '--network', 'none', '--cap-drop', 'ALL'],
    // The scanner unpacks archives into /tmp.
    ...['--read-only', '--tmpfs', '/tmp:rw,noexec,nosuid,size=256m'],
    ...['-v', `${resolve(folder)}:/skills:ro`, IMAGE],
    ...['scan-all', '/skills', '--recursive', '--format', 'json'],
    ...['--policy', '/scanner/policy.yaml', '--fail-on-severity', 'high'],
  ]);
  if (status !== 0 && status !== 1) {
    throw new Error(`The scanner exited ${status}`);
  }
  const findings = readFindings(stdout, folder, skills);
  if (status !== (findings.some(failsScan) ? 1 : 0)) {
    throw new Error(
      `The scanner exited ${status}, which its report doesn't explain`,
    );
  }
  return { findings, skills };
}

try {
  const { values, positionals } = parseArgs({
    options: { findings: { type: 'string' } },
    allowPositionals: true,
  });
  const { findings, skills } = scan(positionals[0] ?? '.agents/skills');
  const failing = findings.filter(failsScan);
  for (const finding of findings) console.log(`${toLogEntry(finding)}\n`);
  console.log(
    `${failing.length > 0 ? 'fail' : 'pass'}: ${skills.length} skills scanned, ${findings.length} findings, ${failing.length} of them HIGH or CRITICAL`,
  );
  if (values.findings) {
    writeFileSync(
      values.findings,
      failing.map((finding) => `${toLine(finding)}\n`).join(''),
    );
  }
  process.exitCode = failing.length > 0 ? 1 : 0;
} catch (error) {
  console.error(error);
  process.exitCode = 2;
}
