import assert from 'node:assert/strict';

const base = process.env.TEST_URL || 'http://127.0.0.1:3001';

async function check(path, status, validate = () => true) {
  const r = await fetch(base + path, { redirect: 'manual' });
  assert.equal(r.status, status, path);
  if (status !== 302) {
    assert.ok(validate(await r.json()), path);
  } else {
    assert.equal(r.headers.get('location'), 'https://example.com/');
  }
  console.log('PASS:', path, 'HTTP', status);
}

await check('/api/health', 200, d => d.database === 'connected');
await check('/api/properties', 200, d => d.length === 3);
await check('/api/properties?minPrice=1000000', 200,
  d => d.length === 1 && d[0].listing_key === 'prop-101');
await check('/api/properties?propertyType=condo', 200,
  d => d.length === 1 && d[0].listing_key === 'prop-102');
await check('/api/properties?minPrice=99999999', 200,
  d => d.length === 0);
await check('/api/properties?minPrice=-500', 400);
await check('/api/properties?minPrice=invalid', 400);
await check('/api/properties?propertyType=invalid', 400);
await check('/api/sponsors', 200, d => d.length === 2);
await check('/api/sponsors?zip=91104', 200, d => d.length === 1);
await check('/api/sponsors?zip=00000', 200, d => d.length === 0);
await check('/api/sponsors?zip=invalid', 400);
await check('/api/sponsors/1/click', 302);

console.log('ALL 13 API TESTS PASSED');
