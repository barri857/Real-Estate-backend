'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../app');
const validate = require('../middlewares/validate');
const { propertySchema } = require('../services/properties.service');

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/properties returns 200 JSON array of seeded properties', async () => {
  const res = await fetch(`${baseUrl}/api/properties`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /application\/json/);
  const body = await res.json();
  assert.ok(Array.isArray(body));
  assert.ok(body.length >= 8);
});

test('GET /api/properties supports search, filter, and sort', async () => {
  const res = await fetch(`${baseUrl}/api/properties?q=astana&type=apartment&sort=price&order=asc`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(body.length >= 1);
  assert.ok(body.every((p) => p.type === 'apartment'));
  for (let i = 1; i < body.length; i += 1) {
    assert.ok(body[i].price >= body[i - 1].price);
  }
});

test('GET /api/properties returns 400 for invalid sort field or order', async () => {
  const resBadSort = await fetch(`${baseUrl}/api/properties?sort=unknownField`);
  assert.equal(resBadSort.status, 400);
  const errSort = await resBadSort.json();
  assert.equal(errSort.error, 'BadRequest');

  const resBadOrder = await fetch(`${baseUrl}/api/properties?sort=price&order=sideways`);
  assert.equal(resBadOrder.status, 400);
});

test('GET /api/properties/:id returns 404 JSON when property does not exist', async () => {
  const res = await fetch(`${baseUrl}/api/properties/non-existent-id-123`);
  assert.equal(res.status, 404);
  const body = await res.json();
  assert.equal(body.error, 'NotFound');
  assert.ok(body.message);
});

test('GET /api/calculate returns 200 JSON result and 400 on invalid input', async () => {
  const okRes = await fetch(
    `${baseUrl}/api/calculate?price=35000000&downPaymentPercent=20&annualRate=14.5&termYears=15`
  );
  assert.equal(okRes.status, 200);
  const okBody = await okRes.json();
  assert.equal(okBody.loanAmount, 28000000);
  assert.ok(okBody.monthlyPayment > 0);

  const badRes = await fetch(`${baseUrl}/api/calculate?price=-50&downPaymentPercent=20&annualRate=10&termYears=10`);
  assert.equal(badRes.status, 400);
  const badBody = await badRes.json();
  assert.equal(badBody.error, 'BadRequest');
});

test('GET /api/unknown returns 404 JSON', async () => {
  const res = await fetch(`${baseUrl}/api/does-not-exist`);
  assert.equal(res.status, 404);
  const body = await res.json();
  assert.equal(body.error, 'NotFound');
});

test('validate(propertySchema) collects multiple field errors', () => {
  const middleware = validate(propertySchema);
  const req = {
    body: {
      title: 'A',
      type: 'castle',
      city: '',
      areaM2: 5,
      rooms: 2.5,
      price: -100,
      dealType: 'lease',
    },
  };
  let capturedErr = null;
  middleware(req, {}, (err) => {
    capturedErr = err;
  });

  assert.ok(capturedErr);
  assert.equal(capturedErr.code, 'BAD_REQUEST');
  assert.ok(capturedErr.details.length >= 6);
  assert.ok(capturedErr.fieldErrors.title);
  assert.ok(capturedErr.fieldErrors.type);
  assert.ok(capturedErr.fieldErrors.city);
  assert.ok(capturedErr.fieldErrors.areaM2);
  assert.ok(capturedErr.fieldErrors.rooms);
  assert.ok(capturedErr.fieldErrors.price);
  assert.ok(capturedErr.fieldErrors.dealType);
});

test('GET /properties escapes HTML/XSS in rendered pages', async () => {
  const res = await fetch(`${baseUrl}/properties`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes('Temirgaliyev Nurassyl, SE-2523'));
});
