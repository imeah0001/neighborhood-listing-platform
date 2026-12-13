import assert from 'node:assert/strict';

const base = process.env.TEST_URL || 'http://127.0.0.1:3001';

async function check(path, expected, options = {}) {
  const r = await fetch(base + path, options);
  assert.equal(r.status, expected, path);
  console.log('PASS:', path, 'HTTP', expected);
  return r;
}

const headers = await check('/api/properties', 200);

assert.equal(headers.headers.has('x-powered-by'), false);
assert.equal(headers.headers.get('x-content-type-options'), 'nosniff');
console.log('PASS: Helmet security headers');

await check('/api/properties', 403, {
  headers: {Origin: 'https://untrusted.example'}
});

const allowed = await check('/api/properties', 200, {
  headers: {Origin: process.env.FRONTEND_ORIGIN || 'http://localhost:8080'}
});

assert.ok(allowed.headers.has('access-control-allow-origin'));
console.log('PASS: Allowed CORS origin');

await check('/api/properties?minPrice=-500', 400);
await check('/api/properties?propertyType=invalid', 400);

await check('/api/admin/status', 401);

await check('/api/admin/status', 200, {
  headers: {'x-admin-api-key': process.env.ADMIN_API_KEY}
});

await check('/api/admin/status', 413, {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({data: 'x'.repeat(11000)})
});

let status;
for (let i = 0; i < 6; i++) {
  status = (await fetch(base + '/api/admin/status')).status;
}
assert.equal(status, 429);
console.log('PASS: Strict admin rate limiting');

let blocked = 0;
for (let i = 1; i <= 105; i++) {
  status = (await fetch(base + '/api/properties')).status;
  if (status === 429) blocked++;
}
assert.equal(status, 429);

console.log('PASS: Public API rate limiting');
console.log('Requests blocked:', blocked);
console.log('Final request status:', status);
console.log('ALL SECURITY SMOKE CHECKS PASSED');
