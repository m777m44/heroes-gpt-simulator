process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123456';
process.env.AUTH_RATE_LIMIT_MAX = '1000';
process.env.LOG_LEVEL = 'silent';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');

let server, base;
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { if (server.closeAllConnections) server.closeAllConnections(); server.close(); });

const parse = async res => { const t = await res.text(); return t ? JSON.parse(t) : {}; };
const uniq = () => `u${Date.now()}${Math.floor(Math.random() * 1e6)}@example.com`;
async function register() {
  const res = await fetch(`${base}/api/auth/register`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'مستخدم اختبار', email: uniq(), password: 'StrongPass123!' }),
  });
  const body = await parse(res);
  assert.equal(res.status, 201);
  assert.equal(body.data.user.passwordHash, undefined); // لا تسريب
  return body.data.accessToken;
}

test('health + security headers', async () => {
  const res = await fetch(`${base}/healthz`);
  assert.equal(res.status, 200);
  assert.ok(res.headers.get('content-security-policy'));
  assert.equal(res.headers.get('x-powered-by'), null);
});
test('validation 400', async () => {
  const res = await fetch(`${base}/api/auth/register`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'bad', password: 'x' }),
  });
  assert.equal(res.status, 400);
});
test('unauthenticated = 401', async () => {
  assert.equal((await fetch(`${base}/api/items`)).status, 401);
});
test('CORS blocked', async () => {
  const res = await fetch(`${base}/api/items`, { headers: { Origin: 'https://evil.example' } });
  assert.equal(res.status, 403);
});
test('CRUD + pagination + ownership', async () => {
  const token = await register();
  const h = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  for (let i = 1; i <= 3; i++) {
    const r = await fetch(`${base}/api/items`, { method: 'POST', headers: h, body: JSON.stringify({ title: `مهمة ${i}` }) });
    assert.equal(r.status, 201);
  }
  const body = await parse(await fetch(`${base}/api/items?page=1&limit=2`, { headers: h }));
  assert.equal(body.data.length, 2);
  assert.equal(body.meta.total, 3);
  assert.equal(body.meta.totalPages, 2);
  const other = await register();
  const leak = await fetch(`${base}/api/items/${body.data[0].id}`, { headers: { Authorization: `Bearer ${other}` } });
  assert.equal(leak.status, 404);
});