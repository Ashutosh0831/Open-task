process.env.NODE_ENV = 'test';

const request = require('supertest');
const app = require('../src/app');
const { client, getDb } = require('../src/db');
const createTables = require('../src/db/createTables');

async function resetDatabase() {
  await createTables();
  const db = getDb();
  await Promise.all([
    db.collection('users').deleteMany({}),
    db.collection('readings').deleteMany({}),
  ]);
}

async function registerUser(email = 'asha@example.com') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Asha', email, password: 'password123' });
  return res.body.token;
}

// Small wrapper so tests don't repeat the auth header every time
function as(token) {
  const send = (method) => (url, body) =>
    request(app)[method](url).set('Authorization', `Bearer ${token}`).send(body);
  return { get: send('get'), post: send('post'), put: send('put'), delete: send('delete') };
}

module.exports = { app, client, getDb, request, resetDatabase, registerUser, as };
