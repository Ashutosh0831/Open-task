const { test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const { app, client, request, resetDatabase, registerUser, as } = require('./helpers');
const { todayIn } = require('../src/utils/dates');

const DAY = '2025-10-15';
let token;
let asha;

beforeEach(async () => {
  await resetDatabase();
  token = await registerUser();
  asha = as(token);
});
after(() => client.close());

const add = (user, slot, value, date = DAY) => user.post('/api/readings', { date, slot, value });

test('adds, edits and deletes a reading', async () => {
  const created = await add(asha, 'morning', 95);
  assert.equal(created.status, 201);
  const { id } = created.body.reading;
  assert.deepEqual(created.body.reading, { id, date: DAY, slot: 'morning', value: 95 });

  const updated = await asha.put(`/api/readings/${id}`, { date: DAY, slot: 'after_lunch', value: 140 });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.reading.value, 140);
  assert.equal(updated.body.reading.slot, 'after_lunch');

  assert.equal((await asha.delete(`/api/readings/${id}`)).status, 204);
  assert.equal((await asha.get(`/api/readings/${id}`)).status, 404);
  assert.equal((await asha.get('/api/readings/not-an-id')).status, 404);
});

test('validates the glucose value', async () => {
  for (const empty of ['', null, undefined]) {
    const res = await add(asha, 'morning', empty);
    assert.equal(res.status, 400);
    assert.equal(res.body.message, 'Please enter a glucose value.');
  }
  for (const bad of [39, 601, 100.5, -50, 'abc', true, '1e2']) {
    const res = await add(asha, 'morning', bad);
    assert.equal(res.status, 400, `${bad} should be rejected`);
    assert.equal(res.body.message, 'Value must be between 40 and 600 mg/dl.');
  }
  assert.equal((await add(asha, 'morning', 40)).status, 201);
  assert.equal((await add(asha, 'after_lunch', 600)).status, 201);
});

test('allows one reading per slot per day', async () => {
  await add(asha, 'after_lunch', 140);
  const res = await add(asha, 'after_lunch', 150);
  assert.equal(res.status, 409);
  assert.equal(res.body.message, 'You already have an After lunch reading for this date.');

  assert.equal((await add(asha, 'after_lunch', 150, '2025-10-14')).status, 201);
});

test('two identical requests at once create one reading', async () => {
  const results = await Promise.all([add(asha, 'morning', 90), add(asha, 'morning', 91)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
});

test('allows at most 4 readings per day', async () => {
  for (const slot of ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']) {
    assert.equal((await add(asha, slot, 120)).status, 201);
  }
  const res = await add(asha, 'morning', 120);
  assert.equal(res.status, 409);
  assert.equal(res.body.message, 'You can add only 4 readings per day.');

  const other = await add(asha, 'morning', 120, '2025-10-14');
  const moved = await asha.put(`/api/readings/${other.body.reading.id}`, {
    date: DAY,
    slot: 'morning',
    value: 120,
  });
  assert.equal(moved.body.message, 'You can add only 4 readings per day.');
});

test('a reading can be edited, but not into a taken slot', async () => {
  const { body } = await add(asha, 'morning', 95);
  await add(asha, 'after_breakfast', 130);
  const url = `/api/readings/${body.reading.id}`;

  assert.equal((await asha.put(url, { date: DAY, slot: 'morning', value: 99 })).status, 200);
  assert.equal((await asha.put(url, { date: DAY, slot: 'after_breakfast', value: 99 })).status, 409);
});

test('rejects future and invalid dates', async () => {
  const future = await add(asha, 'morning', 100, '2999-01-01');
  assert.equal(future.status, 400);
  assert.equal(future.body.message, 'Date cannot be in the future.');
  assert.equal((await add(asha, 'morning', 100, '2025-02-30')).status, 400);
});

test('uses the timezone of the user to decide what today is', async () => {
  // Kiritimati is UTC+14 and Pago Pago is UTC-11, so their dates always differ
  const date = todayIn('Pacific/Kiritimati');
  const addFrom = (zone) =>
    request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Timezone', zone)
      .send({ date, slot: 'morning', value: 100 });

  assert.equal((await addFrom('Pacific/Pago_Pago')).status, 400);
  assert.equal((await addFrom('Pacific/Kiritimati')).status, 201);
});

test('users cannot see or change readings of others', async () => {
  const { body } = await add(asha, 'morning', 95);
  const url = `/api/readings/${body.reading.id}`;
  const ravi = as(await registerUser('ravi@example.com'));

  assert.equal((await ravi.get('/api/readings')).body.total, 0);
  assert.equal((await ravi.get(url)).status, 404);
  assert.equal((await ravi.put(url, { date: DAY, slot: 'morning', value: 200 })).status, 404);
  assert.equal((await ravi.delete(url)).status, 404);
  assert.equal((await asha.get(url)).body.reading.value, 95);
});

test('paginates the list, newest day first', async () => {
  for (const day of ['01', '02', '03']) {
    await add(asha, 'after_dinner', 150, `2025-10-${day}`);
    await add(asha, 'morning', 100, `2025-10-${day}`);
  }
  const first = (await asha.get('/api/readings?page=1&limit=4')).body;
  assert.equal(first.total, 6);
  assert.equal(first.totalPages, 2);
  assert.deepEqual(
    first.readings.map((r) => [r.date, r.slot]),
    [
      ['2025-10-03', 'morning'],
      ['2025-10-03', 'after_dinner'],
      ['2025-10-02', 'morning'],
      ['2025-10-02', 'after_dinner'],
    ]
  );
  assert.equal((await asha.get('/api/readings?page=2&limit=4')).body.readings.length, 2);
  assert.deepEqual(
    (await asha.get('/api/readings?page=1&limit=1')).body.readings.map((r) => r.slot),
    ['morning']
  );
  assert.deepEqual(
    (await asha.get('/api/readings?page=2&limit=1')).body.readings.map((r) => r.slot),
    ['after_dinner']
  );
});
