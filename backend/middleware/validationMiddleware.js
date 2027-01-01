const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

/**
 * Collects express-validator results and passes structured errors to errorHandler.
 */
const handleValidationErrors = (req, _res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array({ onlyFirstError: true }).map((err) => ({
      field: err.path || err.param,
      message: err.msg,
    }));
    return next(ApiError.badRequest(errors[0]?.message || 'Validation failed', errors));
  }
  return next();
};

/**
 * Validates that a route parameter is a valid MongoDB ObjectId.
 */
const validateObjectIdParam = (paramName = 'id') => {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(ApiError.badRequest(`Invalid ${paramName} identifier`));
    }
    return next();
  };
};

module.exports = { handleValidationErrors, validateObjectIdParam };
