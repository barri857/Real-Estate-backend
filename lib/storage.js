const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

function createStorage(file) {
  let pending = Promise.resolve();

  async function readRecords() {
    try {
      const records = JSON.parse(await fs.readFile(file, 'utf8'));
      if (!Array.isArray(records) || records.some(row =>
        !row?.id || !row.input || !row.result || !row.createdAt)) {
        throw new Error('Unexpected history format');
      }
      return records;
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
  }

  function update(change) {
    const operation = pending.then(async () => {
      const records = await readRecords();
      const next = change(records);
      await fs.mkdir(path.dirname(file), { recursive: true });
      const temp = file + '.' + randomUUID() + '.tmp';
      try {
        await fs.writeFile(temp, JSON.stringify(next, null, 2) + '\n', 'utf8');
        await fs.rename(temp, file);
      } finally {
        await fs.rm(temp, { force: true });
      }
    });
    pending = operation.catch(() => {});
    return operation;
  }

  return {
    async list(limit) {
      await pending;
      return (await readRecords()).slice(-limit).reverse();
    },
    async append(input, result) {
      const row = { id: randomUUID(), input, result, createdAt: new Date().toISOString() };
      await update(records => [...records, row]);
      return row;
    },
    clear() { return update(() => []); }
  };
}

module.exports = { createStorage };
