const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const REQUIRED_ENV_VARS = ['MONGO_URI', 'JWT_SECRET'];

const validateEnv = ({ exitOnError = true } = {}) => {
  const missing = REQUIRED_ENV_VARS.filter(
    (key) => !process.env[key] || String(process.env[key]).trim() === ''
  );

  if (missing.length > 0) {
    const message = `Missing required environment variables: ${missing.join(', ')}`;
    if (exitOnError) {
      console.error(`[ENV ERROR] ${message}`);
      process.exit(1);
    }
    throw new Error(message);
  }
};

const env = {
  get port() {
    return parseInt(process.env.PORT, 10) || 5000;
  },
  get nodeEnv() {
    return process.env.NODE_ENV || 'development';
  },
  get isProduction() {
    return this.nodeEnv === 'production';
  },
  get isTest() {
    return this.nodeEnv === 'test';
  },
  get mongoUri() {
    return process.env.MONGO_URI;
  },
  get jwtSecret() {
    return process.env.JWT_SECRET;
  },
  get jwtExpiresIn() {
    return process.env.JWT_EXPIRES_IN || '1d';
  },
  get clientUrl() {
    return process.env.CLIENT_URL || 'http://localhost:5173';
  },
  get gymTimezone() {
    return process.env.GYM_TIMEZONE || 'Asia/Kolkata';
  },
  get adminName() {
    return process.env.ADMIN_NAME || 'Gym Administrator';
  },
  get adminEmail() {
    return process.env.ADMIN_EMAIL;
  },
  get adminPassword() {
    return process.env.ADMIN_PASSWORD;
  },
};

module.exports = { env, validateEnv };
