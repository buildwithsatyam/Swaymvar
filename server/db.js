const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

async function ensureDatabase() {
  const migrationPath = path.join(__dirname, 'migrations', '001_initial.sql');
  await pool.query(fs.readFileSync(migrationPath, 'utf8'));
}

module.exports = { pool, ensureDatabase };
