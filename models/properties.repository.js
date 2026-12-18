'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'properties.json');

async function readAll() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}

async function writeAll(records) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(records, null, 2) + '\n', 'utf8');
}

async function findAll() {
  return readAll();
}

async function findById(id) {
  const records = await readAll();
  return records.find((item) => item.id === id) || null;
}

async function insert(record) {
  const records = await readAll();
  records.push(record);
  await writeAll(records);
  return record;
}

async function updateById(id, updatedRecord) {
  const records = await readAll();
  const index = records.findIndex((item) => item.id === id);
  if (index === -1) {
    return null;
  }
  records[index] = updatedRecord;
  await writeAll(records);
  return updatedRecord;
}

async function removeById(id) {
  const records = await readAll();
  const index = records.findIndex((item) => item.id === id);
  if (index === -1) {
    return false;
  }
  records.splice(index, 1);
  await writeAll(records);
  return true;
}

module.exports = {
  findAll,
  findById,
  insert,
  updateById,
  removeById,
};
