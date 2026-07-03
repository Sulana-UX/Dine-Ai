import 'dotenv/config';
import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1, connectionTimeoutMillis: 12000 });

const r1 = await pool.query(`
  SELECT count(pg_terminate_backend(pid)) as terminated
  FROM pg_stat_activity
  WHERE datname = current_database()
    AND pid <> pg_backend_pid()
    AND state IN ('idle','idle in transaction','idle in transaction (aborted)')
`);
console.log('Terminated stale connections:', r1.rows[0].terminated);

const r2 = await pool.query(`SELECT count(*) as c FROM pg_stat_activity WHERE datname = current_database()`);
console.log('Remaining connections (including this one):', r2.rows[0].c);

await pool.end();
