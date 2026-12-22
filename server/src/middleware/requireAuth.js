const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');
const config = require('../config');
const ApiError = require('../utils/ApiError');

function requireAuth(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) {
    throw new ApiError(401, 'Please log in to continue.');
  }
  try {
    const { userId } = jwt.verify(token, config.jwtSecret);
    if (typeof userId !== 'string' || !/^[0-9a-f]{24}$/i.test(userId) || !ObjectId.isValid(userId)) {
      throw new Error('Invalid user id');
    }
    req.userId = userId;
  } catch {
    throw new ApiError(401, 'Your session has expired. Please log in again.');
  }
  next();
}

module.exports = requireAuth;
