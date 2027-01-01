const jwt = require('jsonwebtoken');
const Staff = require('../models/Staff');
const { env } = require('../config/environment');
const ApiError = require('../utils/ApiError');

/**
 * Authenticates requests using Bearer JWT token in the Authorization header.
 * Rejects missing, malformed, expired, invalid, or deactivated staff tokens.
 */
const protect = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Authentication token is missing or invalid');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw ApiError.unauthorized('Authentication token is missing');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw ApiError.unauthorized('Session expired. Please log in again.');
      }
      throw ApiError.unauthorized('Invalid authentication token');
    }

    const staff = await Staff.findById(decoded.id).select('-password');
    if (!staff) {
      throw ApiError.unauthorized('Account associated with this token no longer exists');
    }

    if (!staff.isActive) {
      throw ApiError.unauthorized('Your account has been deactivated. Please contact an administrator.');
    }

    req.user = staff;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { protect };
