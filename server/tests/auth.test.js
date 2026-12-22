const { test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const { app, client, getDb, request, resetDatabase, registerUser, as } = require('./helpers');

beforeEach(resetDatabase);
after(() => client.close());

test('registers a user and stores a bcrypt hash', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Asha', email: 'Asha@Example.com', password: 'password123' });

  assert.equal(res.status, 201);
  assert.equal(res.body.user.email, 'asha@example.com');
  assert.ok(res.body.token);
  assert.equal(res.body.user.password_hash, undefined);

  const user = await getDb().collection('users').findOne({ email: 'asha@example.com' });
  assert.match(user.password_hash, /^\$2b\$/);
});

test('rejects bad registration details', async () => {
  const good = { name: 'Asha', email: 'asha@example.com', password: 'password123' };
  const cases = [
    [{ name: ' ' }, 'name'],
    [{ email: 'nope' }, 'email'],
    [{ password: 'short' }, 'password'],
  ];
  for (const [change, field] of cases) {
    const res = await request(app).post('/api/auth/register').send({ ...good, ...change });
    assert.equal(res.status, 400);
    assert.equal(res.body.field, field);
  }
});

test('does not allow the same email twice', async () => {
  await registerUser();
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Other', email: 'ASHA@example.com', password: 'password123' });
  assert.equal(res.status, 409);
});

test('logs in with the right password only', async () => {
  await registerUser();
  const login = (password) =>
    request(app).post('/api/auth/login').send({ email: 'asha@example.com', password });

  const ok = await login('password123');
  assert.equal(ok.status, 200);
  const me = await as(ok.body.token).get('/api/auth/me');
  assert.equal(me.body.user.name, 'Asha');

  const wrong = await login('password124');
  assert.equal(wrong.status, 401);
  assert.equal(wrong.body.message, 'Incorrect email or password.');
});

test('readings and reports need a valid token', async () => {
  assert.equal((await request(app).get('/api/readings')).status, 401);
  assert.equal((await as('garbage').get('/api/reports/daily?date=2026-10-15')).status, 401);
});
