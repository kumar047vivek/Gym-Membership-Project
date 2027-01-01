const ApiError = require('../utils/ApiError');

/**
 * Enforces server-side role-based access control.
 * Never trusts role information supplied by the client request body or headers.
 */
const authorize = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        ApiError.forbidden('You do not have permission to perform this action')
      );
    }

    return next();
  };
};

module.exports = { authorize };
