const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const isTest = process.env.NODE_ENV === 'test';

const config = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGODB_URI || process.env.DATABASE_URL,
  databaseName: isTest
    ? process.env.MONGODB_TEST_DATABASE || 'sweety_test'
    : process.env.MONGODB_DATABASE || 'sweety',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

if (!config.mongoUri) {
  throw new Error('MONGODB_URI is not set. See .env.example');
}
if (!/^mongodb(\+srv)?:\/\//i.test(config.mongoUri)) {
  throw new Error('MONGODB_URI must be a MongoDB connection string.');
}
if (!config.jwtSecret) {
  throw new Error('JWT_SECRET is not set. See .env.example');
}

module.exports = config;
