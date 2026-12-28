'use strict';
require('dotenv').config({ quiet: true });
const { Pool } = require('pg');
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is missing; copy .env.example to .env.');
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
pool.on('error', err => console.error('Idle database connection failed:', err.code || err.message));
module.exports = pool;
