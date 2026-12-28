'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const pool = require('../db/pool');
(async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const name of ['schema.sql', 'seed.sql']) {
      await client.query(await fs.readFile(path.join(__dirname, '..', 'db', name), 'utf8'));
    }
    if (process.env.STUDENT_ID) {
      await client.query("UPDATE properties SET description = $1 WHERE id = $2", [
        `Bright corner apartment with panoramic windows on Mangilik El Avenue. Listed by Temirgaliyev Nurassyl, SE-2523, Student ID: ${process.env.STUDENT_ID}.`,
        'a1f2c3d4-1001-4b8e-9a10-000000000001'
      ]);
    }
    await client.query('COMMIT');
    console.log('Schema and seed complete.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
})().catch(err => { console.error(err); process.exitCode = 1; }).finally(() => pool.end());
