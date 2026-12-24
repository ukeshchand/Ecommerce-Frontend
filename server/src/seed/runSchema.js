import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  const schemaPath = path.join(__dirname, '..', '..', 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  console.log('Applying schema...');
  await pool.query(sql);
  console.log('Schema applied.');
  await pool.end();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

