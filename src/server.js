const http = require('node:http');
const { route } = require('./router');
const { HttpError, sendError } = require('./utils');

const port = Number(process.env.PORT || 3000);

const server = http.createServer(async (req, res) => {
  const started = Date.now();
  const timestamp = new Date().toISOString();

  res.on('finish', () => {
    console.log(
      `[${timestamp}] ${req.method} ${req.url} ${res.statusCode} - ${Date.now() - started}ms`
    );
  });

  try {
    await route(req, res);
  } catch (error) {
    if (error instanceof HttpError) {
      sendError(res, error.status, error.message, error.details);
    } else {
      console.error(error);
      if (!res.headersSent) sendError(res, 500, 'Internal server error');
      else res.end();
    }
  }
});

server.listen(port, () => {
  console.log(`Products API listening on http://localhost:${port}`);
});
