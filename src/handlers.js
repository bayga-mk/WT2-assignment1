const { randomUUID } = require('node:crypto');
const { readAll, writeAll, withWriteLock } = require('./storage');
const { validateProduct } = require('./validate');
const { HttpError, sendJson, parseBody } = require('./utils');

const resourcePath = '/api/products';

function info(req, res) {
  sendJson(res, 200, {
    data: {
      fullName: 'Baygali Zhumabay',
      group: 'SE-2531',
      variant: 4,
      resource: 'products',
      endpoints: [
        'GET /',
        'GET /api/products',
        'GET /api/products?category=<value>',
        'GET /api/products/:id',
        'POST /api/products',
        'PUT /api/products/:id',
        'PATCH /api/products/:id',
        'DELETE /api/products/:id',
      ],
    },
  });
}

function findIndex(records, id) {
  const index = records.findIndex((product) => product.id === id);
  if (index === -1) throw new HttpError(404, 'Product not found');
  return index;
}

async function listProducts(req, res, url) {
  let records = await readAll();
  if (url.searchParams.has('category')) {
    const category = url.searchParams.get('category').toLowerCase();
    records = records.filter(
      (product) => product.category.toLowerCase() === category
    );
  }
  sendJson(res, 200, { count: records.length, data: records });
}

async function getProduct(req, res, id) {
  const records = await readAll();
  sendJson(res, 200, { data: records[findIndex(records, id)] });
}

async function createProduct(req, res) {
  const fields = validateProduct(await parseBody(req));
  await withWriteLock(async () => {
    const records = await readAll();
    const timestamp = new Date().toISOString();
    const product = {
      id: randomUUID(),
      ...fields,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    records.push(product);
    await writeAll(records);
    sendJson(res, 201, { data: product }, {
      Location: `${resourcePath}/${product.id}`,
    });
  });
}

async function replaceProduct(req, res, id) {
  await withWriteLock(async () => {
    const records = await readAll();
    const index = findIndex(records, id);
    // Check existence before parsing or validating the body (404 before 400).
    const fields = validateProduct(await parseBody(req));
    const product = {
      id: records[index].id,
      ...fields,
      createdAt: records[index].createdAt,
      updatedAt: new Date().toISOString(),
    };
    records[index] = product;
    await writeAll(records);
    sendJson(res, 200, { data: product });
  });
}

async function patchProduct(req, res, id) {
  await withWriteLock(async () => {
    const records = await readAll();
    const index = findIndex(records, id);
    const fields = validateProduct(await parseBody(req), true);
    const product = {
      ...records[index],
      ...fields,
      updatedAt: new Date().toISOString(),
    };
    records[index] = product;
    await writeAll(records);
    sendJson(res, 200, { data: product });
  });
}

async function deleteProduct(req, res, id) {
  await withWriteLock(async () => {
    const records = await readAll();
    const index = findIndex(records, id);
    records.splice(index, 1);
    await writeAll(records);
    sendJson(res, 204);
  });
}

module.exports = {
  info, listProducts, getProduct, createProduct,
  replaceProduct, patchProduct, deleteProduct,
};
