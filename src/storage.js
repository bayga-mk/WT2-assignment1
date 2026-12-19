const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const dataFile = path.join(__dirname, '..', 'data', 'products.json');

async function readAll() {
  let content;
  try {
    content = await fs.readFile(dataFile, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await fs.mkdir(path.dirname(dataFile), { recursive: true });
    try {
      await fs.writeFile(dataFile, '[]\n', { encoding: 'utf8', flag: 'wx' });
      return [];
    } catch (createError) {
      // Another request may already have created the file.
      if (createError.code !== 'EEXIST') throw createError;
      content = await fs.readFile(dataFile, 'utf8');
    }
  }

  const records = JSON.parse(content);
  if (!Array.isArray(records)) throw new Error('Data file must contain an array');
  return records;
}

async function writeAll(records) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  const tempFile = `${dataFile}.${randomUUID()}.tmp`;
  try {
    // Replace the file only after the full new JSON has been written.
    await fs.writeFile(tempFile, JSON.stringify(records, null, 2) + '\n', 'utf8');
    await fs.rename(tempFile, dataFile);
  } finally {
    await fs.rm(tempFile, { force: true });
  }
}

// Serialize read-modify-write operations so simultaneous requests cannot
// overwrite each other's changes. A failed operation does not block the queue.
let pendingWrite = Promise.resolve();

function withWriteLock(operation) {
  const result = pendingWrite.then(operation);
  pendingWrite = result.catch(() => {});
  return result;
}

module.exports = { readAll, writeAll, withWriteLock };
