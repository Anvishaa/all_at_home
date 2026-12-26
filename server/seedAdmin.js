require('dotenv').config();
const bcrypt = require('bcrypt');
const pool = require('./db');

async function main() {
  const hash = await bcrypt.hash('adminpass123', 10);
  const user = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin') RETURNING id`,
    ['Admin One', 'admin@example.com', hash]
  );
  await pool.query(
    'INSERT INTO building_admins (user_id, building_id) VALUES ($1, 1)',
    [user.rows[0].id]
  );
  console.log('admin created, id', user.rows[0].id);
  await pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });