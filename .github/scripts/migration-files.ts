// What a migration file is, and when two texts of one are the same SQL, for
// apply-migrations.mjs and checks/migrations.ts.

export const MIGRATIONS_FOLDER = 'supabase/migrations';

/** A migration's file name. The first group is its timestamp, the version the history records. */
export const MIGRATION_FILE = /^(\d{14})_\w+\.sql$/;

// Quoted text, whose every character counts (a string, a name, a dollar-quoted
// body or a block comment), or a run of what separates words and statements.
const TOKENS =
  /(?<quoted>\b[Ee]'(?:[^'\\]|\\.|'')*'|'[^']*'|"[^"]*"|(?<tag>\$\w*\$)[\s\S]*?\k<tag>|\/\*[\s\S]*?\*\/)|(?:--.*|[\s;])+/g;

/**
 * The SQL as it is compared: two texts with the same result are the same
 * migration. The history holds a migration's statements without the semicolons
 * and blank lines between them. `--` comments outside quoted text don't count,
 * so rewording one in an applied migration is no edit. An edit can go unnoticed
 * after a nested block comment, a string continued on the next line, or a
 * dollar tag with a letter outside a-z.
 */
export const comparableSql = (sql: string): string =>
  sql
    .replace(TOKENS, (...match) => {
      const groups = match.at(-1) as { quoted?: string };
      return groups.quoted ?? ' ';
    })
    .trim();
