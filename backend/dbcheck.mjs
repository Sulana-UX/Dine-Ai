import 'dotenv/config';
import pg from 'pg';
const { Pool } = pg;

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1, connectionTimeoutMillis: 12000 });
const r = await pool.query(`
  SELECT state, count(*)
  FROM pg_stat_activity
  WHERE datname = current_database()
  GROUP BY state
  ORDER BY count DESC
`);
console.log('Connection states:');
r.rows.forEach(row => console.log(' ', row.state, '→', row.count));
const total = r.rows.reduce((s, row) => s + parseInt(row.count), 0);
console.log('Total:', total, '/ 15 limit');
await pool.end();
