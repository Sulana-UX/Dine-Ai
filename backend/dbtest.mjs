const { Pool } = require('./node_modules/pg');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1,
  connectionTimeoutMillis: 12000,
});
pool.query('SELECT count(*) FROM pg_stat_activity WHERE datname = current_database()')
  .then(r => { console.log('DB OK. Active connections:', r.rows[0].count); pool.end(); })
  .catch(e => { console.error('DB FAIL:', e.message); pool.end(); });
