import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const here = path.dirname(fileURLToPath(import.meta.url));

export const POSTGRES_URL =
  process.env.POSTGRES_URL ?? 'postgres://dai:dai@localhost:7432/dai';

export function createPool(): pg.Pool {
  return new pg.Pool({
    connectionString: POSTGRES_URL,
    // Keep IDIF tables isolated from dai's public schema.
    options: '-c search_path=idif,public',
    max: 10,
  });
}

export async function migrate(pool: pg.Pool): Promise<void> {
  const sql = await readFile(path.join(here, '../migrations/001-idif.sql'), 'utf8');
  await pool.query(sql);
}

export async function ensureSchema(pool: pg.Pool): Promise<void> {
  await migrate(pool);
}
