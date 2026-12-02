import { readFile, readdir } from 'node:fs/promises';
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

/**
 * Apply each migration file exactly once.
 *
 * The SQL files are idempotent DDL, but several statements also rewrite data
 * (for example downgrading subscriptions without a receipt). Re-running them on
 * every boot would silently undo later state, so the applied set is persisted.
 */
export async function migrate(pool: pg.Pool): Promise<void> {
  await pool.query('CREATE SCHEMA IF NOT EXISTS idif');
  await pool.query(
    `CREATE TABLE IF NOT EXISTS idif.idif_schema_migrations (
       version    TEXT PRIMARY KEY,
       applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
     )`,
  );
  const dir = path.join(here, '../migrations');
  const files = (await readdir(dir))
    .filter((file) => file.endsWith('.sql'))
    .sort();
  for (const file of files) {
    const applied = await pool.query(
      'SELECT 1 FROM idif.idif_schema_migrations WHERE version=$1',
      [file],
    );
    if ((applied.rowCount ?? 0) > 0) continue;
    const sql = await readFile(path.join(dir, file), 'utf8');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query(
        'INSERT INTO idif.idif_schema_migrations (version) VALUES ($1)',
        [file],
      );
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }
}

export async function ensureSchema(pool: pg.Pool): Promise<void> {
  await migrate(pool);
}
