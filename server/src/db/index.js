const { MongoClient } = require('mongodb');
const config = require('../config');

const client = new MongoClient(config.mongoUri);

async function connect() {
  await client.connect();
  return client.db(config.databaseName);
}

function getDb() {
  return client.db(config.databaseName);
}

module.exports = { client, connect, getDb };
