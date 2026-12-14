const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { calculateMortgage } = require('./lib/calculator');
const { validate } = require('./lib/validate');
const { createStorage } = require('./lib/storage');
const { sendHtml, sendJson, readBody, parseQuery, sendError, logRequest } = require('./lib/http-utils');
const views = require('./lib/views');

const methods = {
  '/': ['GET'],
  '/calculate': ['POST'],
  '/api/calculate': ['GET'],
  '/api/history': ['GET', 'DELETE'],
  '/history': ['GET'],
  '/about': ['GET'],
  '/style.css': ['GET']
};

function readPage(file) {
  return fs.readFile(path.join(__dirname, 'public', file), 'utf8');
}

function createServer(options = {}) {
  const file = options.historyFile || path.join(__dirname, 'data/history.json');
  const storage = createStorage(file);

  return http.createServer(async (req, res) => {
    const url = URL.parse(req.url, 'http://localhost');
    const route = url?.pathname || '/';
    logRequest(req, res, route, options.log);

    try {
      if (!url) return sendError(res, route, 400, 'Invalid URL');

      const allowed = methods[route];
      if (!allowed) return sendError(res, route, 404, 'Page not found');
      if (!allowed.includes(req.method)) {
        res.setHeader('Allow', allowed.join(', '));
        return sendError(res, route, 405, 'Method not allowed');
      }

      if (route === '/') {
        const html = await readPage('index.html');
        return sendHtml(res, 200, views.form(html));
      }

      if (route === '/calculate' || route === '/api/calculate') {
        const isForm = route === '/calculate';
        const input = isForm ? await readBody(req) : parseQuery(url.searchParams);
        const { ok, values, errors } = validate(input);

        if (!ok) {
          if (!isForm) return sendJson(res, 400, { error: 'ValidationError', details: errors });
          const html = await readPage('index.html');
          return sendHtml(res, 400, views.form(html, input, errors));
        }

        const result = calculateMortgage(values);
        const record = await storage.append(values, result);
        if (isForm) return sendHtml(res, 200, views.result(record));
        return sendJson(res, 200, { input: values, result, calculatedAt: record.createdAt });
      }

      if (route === '/history') {
        const records = await storage.list(10);
        return sendHtml(res, 200, views.history(records));
      }

      if (route === '/api/history') {
        if (req.method === 'DELETE') {
          await storage.clear();
          res.writeHead(204);
          return res.end();
        }
        const limits = url.searchParams.getAll('limit');
        const text = limits[0] ?? '20';
        const limit = Number(text);
        if (limits.length > 1 || !/^\d+$/.test(text) || limit < 1 || limit > 100) {
          const details = { limit: 'Enter one integer from 1 to 100.' };
          return sendJson(res, 400, { error: 'ValidationError', details });
        }
        return sendJson(res, 200, await storage.list(limit));
      }

      if (route === '/about') return sendHtml(res, 200, views.about());

      if (route === '/style.css') {
        const css = await readPage('style.css');
        res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
        res.end(css);
      }
    } catch (error) {
      if (error.status === 413 || error.status === 415) {
        return sendError(res, route, error.status, error.message);
      }
      console.error(error);
      sendError(res, route, 500, 'Internal server error');
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const server = createServer();
  server.listen(port, '127.0.0.1', () => {
    console.log('Real Estate: http://localhost:' + port);
  });
}

module.exports = { createServer };
