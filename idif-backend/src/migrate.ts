import { createPool, migrate } from './db.ts';

const pool = createPool();
try {
  await migrate(pool);
  console.log('idif-backend: schema ready');
} finally {
  await pool.end();
}
