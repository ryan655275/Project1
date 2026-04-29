/**
 * Run once to create the initial admin account:
 *   node server/seed.js
 */
import 'dotenv/config';
import bcrypt from 'bcrypt';
import { initDb } from './db.js';

const db = initDb(process.env.DB_PATH || './data/family.db');

const email = process.argv[2] || 'admin@family.local';
const password = process.argv[3] || 'family123';
const name = process.argv[4] || 'Admin';

const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
if (existing) {
  console.log(`User ${email} already exists (id=${existing.id})`);
  process.exit(0);
}

const hash = bcrypt.hashSync(password, 12);
const result = db.prepare(
  `INSERT INTO users (name, email, password, role, color) VALUES (?, ?, ?, 'admin', '#6366f1')`
).run(name, email, hash);

console.log(`Created admin user: ${email} (id=${result.lastInsertRowid})`);
console.log(`Password: ${password}`);
