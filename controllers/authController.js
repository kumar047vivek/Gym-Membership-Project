const Staff = require('../models/Staff');
const generateToken = require('../utils/generateToken');
const ApiError = require('../utils/ApiError');

/**
 * POST /api/auth/login
 * Authenticates staff/admin using email and password, returns JWT and staff profile.
 */
const login = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    const staff = await Staff.findOne({ email }).select('+password');
    if (!staff) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    if (!staff.isActive) {
      throw ApiError.forbidden('Your account is inactive. Please contact an administrator.');
    }

    const isMatch = await staff.comparePassword(password);
    if (!isMatch) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const token = generateToken(staff);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: staff.toJSON(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 * Returns currently authenticated staff member profile.
 */
const getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Authenticated user retrieved',
      data: {
        user: req.user.toJSON(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/logout
 * Stateless JWT logout acknowledgement. Client removes stored token.
 */
const logout = async (_req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { login, getMe, logout };
