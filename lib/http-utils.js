const { page } = require('./views');
const BODY_LIMIT = 10 * 1024;

function logRequest(req, res, route, log = console.log) {
  const start = performance.now();
  res.on('finish', () => {
    const time = (performance.now() - start).toFixed(1);
    log(`${new Date().toISOString()} ${req.method} ${route} ${res.statusCode} ${time}ms`);
  });
}

function sendError(res, route, status, message) {
  if (route.startsWith('/api/')) {
    return sendJson(res, status, { error: message });
  }
  sendHtml(res, status, page(message, `<h1>${message}</h1>`));
}

function sendHtml(res, status, html) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function parseQuery(params) {
  const fields = Object.create(null);
  for (const [key, value] of params) {
    fields[key] = Object.hasOwn(fields, key) ? null : value.trim();
  }
  return fields;
}

function tooLarge() {
  return Object.assign(new Error('The request exceeds 10 KB.'), { status: 413 });
}

async function readBody(req) {
  const type = req.headers['content-type'] || '';
  if (type.split(';')[0].trim() !== 'application/x-www-form-urlencoded') {
    const error = new Error('Use a URL-encoded form.');
    error.status = 415;
    throw error;
  }
  if (Number(req.headers['content-length']) > BODY_LIMIT) {
    req.resume();
    throw tooLarge();
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > BODY_LIMIT) {
      req.resume();
      throw tooLarge();
    }
    chunks.push(chunk);
  }
  return parseQuery(new URLSearchParams(Buffer.concat(chunks).toString('utf8')));
}

module.exports = { sendHtml, sendJson, readBody, parseQuery, sendError, logRequest };
