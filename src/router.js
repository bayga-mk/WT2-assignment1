const { URL } = require('node:url');
const handlers = require('./handlers');
const { sendError } = require('./utils');

async function route(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const pathname = url.pathname;
  const method = req.method;
  let routes;
  let parameter;

  if (pathname === '/') {
    routes = { GET: handlers.info };
  } else if (pathname === '/api/products') {
    routes = {
      GET: handlers.listProducts,
      POST: handlers.createProduct,
    };
    parameter = url;
  } else {
    const match = pathname.match(/^\/api\/products\/([^/]+)$/);
    if (match) {
      routes = {
        GET: handlers.getProduct,
        PUT: handlers.replaceProduct,
        PATCH: handlers.patchProduct,
        DELETE: handlers.deleteProduct,
      };
      parameter = match[1];
    }
  }

  if (!routes) {
    return sendError(res, 404, 'Route not found');
  }

  if (!Object.hasOwn(routes, method)) {
    return sendError(res, 405, 'Method not allowed', undefined, {
      Allow: Object.keys(routes).join(', '),
    });
  }

  await routes[method](req, res, parameter);
}

module.exports = { route };
