const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { env } = require('../config/environment');

const notFoundHandler = (req, _res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = Array.isArray(err.errors) ? err.errors : [];

  // Invalid MongoDB ObjectId
  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
    errors = [{ field: err.path, message }];
  }

  // Mongoose validation error
  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyPattern || err.keyValue || {});
    const fieldLabel = duplicateFields.join(', ') || 'field';
    if (duplicateFields.includes('memberId') && duplicateFields.includes('checkInDate')) {
      message = 'Member has already checked in today';
    } else if (duplicateFields.includes('phone')) {
      message = 'A member with this phone number already exists';
    } else if (duplicateFields.includes('email')) {
      message = 'An account with this email already exists';
    } else if (duplicateFields.includes('referredMemberId')) {
      message = 'This member already has a referral record';
    } else if (duplicateFields.includes('idempotencyKey')) {
      message = 'Duplicate transaction detected and rejected';
    } else if (duplicateFields.includes('name')) {
      message = 'A plan with this name already exists';
    } else {
      message = `Duplicate value for ${fieldLabel}`;
    }
    errors = duplicateFields.map((field) => ({ field, message }));
  }

  // JSON syntax error in request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON in request body';
  }

  if (!env.isTest && statusCode >= 500) {
    console.error('[ERROR]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};

module.exports = { notFoundHandler, errorHandler };
