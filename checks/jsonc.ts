import { readFileSync } from 'node:fs';
import ts from 'typescript';

/** The value of a JSON file that has comments, such as devcontainer.json. */
export function readJsonc(file: string): unknown {
  const { config, error } = ts.parseConfigFileTextToJson(
    file,
    readFileSync(file, 'utf8'),
  );
  if (error) throw new Error(`${file}: ${String(error.messageText)}`);
  return config;
}
