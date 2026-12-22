const { connect } = require('./index');

async function createTables() {
  const db = await connect();
  await Promise.all([
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('readings').createIndex(
      { user_id: 1, date: 1, slot: 1 },
      { unique: true }
    ),
    db.collection('readings').createIndex({ user_id: 1, date: -1 }),
  ]);
}

module.exports = createTables;
