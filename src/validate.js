const { HttpError } = require('./utils');

const fields = {
  name: {
    required: true,
    valid: (value) => typeof value === 'string' && value.trim().length > 0,
    message: 'name must be a non-empty string',
  },
  category: {
    required: true,
    valid: (value) => typeof value === 'string' && value.trim().length > 0,
    message: 'category must be a non-empty string',
  },
  price: {
    required: true,
    valid: (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0,
    message: 'price must be a number greater than or equal to 0',
  },
  inStock: {
    required: false,
    valid: (value) => typeof value === 'boolean',
    message: 'inStock must be a boolean',
  },
};

function validateProduct(body, partial = false) {
  const errors = [];
  const product = {};

  // Accept only the fields listed for variant 4. Server fields are ignored.
  for (const [field, rule] of Object.entries(fields)) {
    if (!Object.hasOwn(body, field)) {
      if (!partial && rule.required) errors.push(`${field} is required`);
      continue;
    }
    if (!rule.valid(body[field])) {
      errors.push(rule.message);
    } else {
      product[field] = body[field];
    }
  }

  if (errors.length > 0) {
    throw new HttpError(400, 'Validation failed', errors);
  }
  return product;
}

module.exports = { validateProduct };
