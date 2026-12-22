const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');
const { getDb } = require('../db');
const config = require('../config');
const ApiError = require('../utils/ApiError');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

const SALT_ROUNDS = 10;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

function createToken(userId) {
  return jwt.sign({ userId: userId.toString() }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

router.post('/register', async (req, res) => {
  const name = clean(req.body?.name);
  const email = clean(req.body?.email).toLowerCase();
  const password = req.body?.password;

  if (!name) throw new ApiError(400, 'Please enter your name.', 'name');
  if (name.length > 100) throw new ApiError(400, 'Name is too long.', 'name');
  if (!EMAIL_PATTERN.test(email) || email.length > 255) {
    throw new ApiError(400, 'Please enter a valid email address.', 'email');
  }
  if (typeof password !== 'string' || password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters.', 'password');
  }
  // bcrypt ignores everything after 72 bytes
  if (Buffer.byteLength(password) > 72) {
    throw new ApiError(400, 'Password is too long.', 'password');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = { name, email, password_hash: passwordHash };
  try {
    const { insertedId } = await getDb().collection('users').insertOne(user);
    user._id = insertedId;
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'An account with this email already exists.', 'email');
    }
    throw err;
  }

  res.status(201).json({
    user: { id: user._id.toString(), name, email },
    token: createToken(user._id),
  });
});

router.post('/login', async (req, res) => {
  const email = clean(req.body?.email).toLowerCase();
  const password = req.body?.password;

  if (!email) throw new ApiError(400, 'Please enter your email.', 'email');
  if (typeof password !== 'string' || !password) {
    throw new ApiError(400, 'Please enter your password.', 'password');
  }

  const user = await getDb().collection('users').findOne({ email });
  const matches = user && (await bcrypt.compare(password, user.password_hash));
  if (!matches) throw new ApiError(401, 'Incorrect email or password.');

  res.json({
    user: { id: user._id.toString(), name: user.name, email: user.email },
    token: createToken(user._id),
  });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await getDb().collection('users').findOne({ _id: new ObjectId(req.userId) });
  if (!user) throw new ApiError(401, 'Please log in to continue.');
  res.json({ user: { id: user._id.toString(), name: user.name, email: user.email } });
});

module.exports = router;
