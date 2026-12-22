const { test, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const { client, resetDatabase, registerUser, as } = require('./helpers');
const { previousMonth, monthToDate } = require('../src/utils/dates');

let asha;

beforeEach(async () => {
  await resetDatabase();
  asha = as(await registerUser());
});
after(() => client.close());

const add = (date, slot, value) => asha.post('/api/readings', { date, slot, value });
const report = async (type, date) => (await asha.get(`/api/reports/${type}?date=${date}`)).body;

test('works out the date ranges', () => {
  assert.deepEqual(monthToDate('2026-10-15'), { from: '2026-10-01', to: '2026-10-15' });
  assert.deepEqual(previousMonth('2026-10-15'), { from: '2026-09-01', to: '2026-09-30' });
  assert.deepEqual(previousMonth('2026-01-31'), { from: '2025-12-01', to: '2025-12-31' });
  assert.deepEqual(previousMonth('2024-03-31'), { from: '2024-02-01', to: '2024-02-29' });
});

test('daily report has a summary and the readings of that day', async () => {
  await add('2025-10-15', 'after_lunch', 151);
  await add('2025-10-15', 'morning', 100);
  await add('2025-10-15', 'after_breakfast', 141);
  await add('2025-10-14', 'morning', 300);

  const body = await report('daily', '2025-10-15');
  assert.equal(body.highest, 151);
  assert.equal(body.lowest, 100);
  assert.equal(body.average, 130.7); // 392 / 3 = 130.666...
  assert.equal(body.count, 3);
  assert.deepEqual(
    body.readings.map((r) => r.slot),
    ['morning', 'after_breakfast', 'after_lunch']
  );
});

test('month-to-date and monthly only include their own range', async () => {
  await add('2025-08-31', 'morning', 500);
  await add('2025-09-01', 'morning', 90);
  await add('2025-09-30', 'morning', 110);
  await add('2025-10-01', 'morning', 120);
  await add('2025-10-15', 'morning', 180);
  await add('2025-10-16', 'morning', 400);

  const toDate = await report('month-to-date', '2025-10-15');
  assert.deepEqual([toDate.highest, toDate.lowest, toDate.average, toDate.count], [180, 120, 150, 2]);

  const monthly = await report('monthly', '2025-10-15');
  assert.deepEqual([monthly.from, monthly.to], ['2025-09-01', '2025-09-30']);
  assert.deepEqual([monthly.highest, monthly.lowest, monthly.average, monthly.count], [110, 90, 100, 2]);
});

test('empty report', async () => {
  const body = await report('daily', '2025-10-15');
  assert.equal(body.count, 0);
  assert.equal(body.average, null);
  assert.deepEqual(body.readings, []);
});

test('needs a valid date and report type', async () => {
  assert.equal((await asha.get('/api/reports/daily')).status, 400);
  assert.equal((await asha.get('/api/reports/yearly?date=2025-10-15')).status, 404);
});
