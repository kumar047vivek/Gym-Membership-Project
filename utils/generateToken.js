const jwt = require('jsonwebtoken');
const { env } = require('../config/environment');

const generateToken = (staff) => {
  return jwt.sign(
    {
      id: staff._id.toString(),
      role: staff.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    }
  );
};

module.exports = generateToken;
