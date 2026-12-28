import { describe, expect, it } from 'vitest';

import { readConnection } from './psql';

const SCRIPT = `#!/usr/bin/env bash
export PGHOST="db.example.com"
export PGPORT="5432"
export PGUSER="cli_login_postgres.abcdefghijklmnopqrst"
export PGPASSWORD="a"b$c="
export PGDATABASE="postgres"

pg_dump \\
    --schema-only
`;

describe('readConnection', () => {
  it("reads the connection from the Supabase CLI's dry run", () => {
    expect(readConnection(SCRIPT)).toEqual({
      PGHOST: 'db.example.com',
      PGPORT: '5432',
      PGUSER: 'cli_login_postgres.abcdefghijklmnopqrst',
      PGPASSWORD: 'a"b$c=',
      PGDATABASE: 'postgres',
    });
  });

  it('names what is missing, without the password', () => {
    const script = SCRIPT.replace(/export PGHOST.*\n/, '');
    expect(() => readConnection(script)).toThrow(/^(?!.*b\$c).*no PGHOST/s);
  });
});
