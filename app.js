const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { env } = require('./config/environment');
const { getDBStatus } = require('./config/db');
const { apiLimiter } = require('./middleware/rateLimitMiddleware');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const staffRoutes = require('./routes/staffRoutes');
const memberRoutes = require('./routes/memberRoutes');
const { plansRouter, membershipsRouter } = require('./routes/membershipRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const loyaltyRoutes = require('./routes/loyaltyRoutes');
const referralRoutes = require('./routes/referralRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();

// Trust proxy for Render / reverse proxies so rate limiting & IPs work accurately
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// CORS configuration strictly driven by environment variable CLIENT_URL
const allowedOrigins = env.clientUrl
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no Origin header (e.g., server-to-server, health checks, curl)
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS policy`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Request parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Logging
if (!env.isTest) {
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));
}

// Health check endpoint (returns status without exposing secrets)
app.get('/api/health', (_req, res) => {
  const dbStatus = getDBStatus();
  const statusCode = dbStatus.connected ? 200 : 503;

  res.status(statusCode).json({
    success: dbStatus.connected,
    message: dbStatus.connected ? 'FitTrack API is healthy' : 'Database connection unavailable',
    data: {
      status: dbStatus.connected ? 'ok' : 'degraded',
      database: dbStatus.state,
      timezone: env.gymTimezone,
      timestamp: new Date().toISOString(),
    },
  });
});

// Rate limiting across API endpoints
app.use('/api', apiLimiter);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/plans', plansRouter);
app.use('/api/memberships', membershipsRouter);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/loyalty', loyaltyRoutes);
app.use('/api/referrals', referralRoutes);
app.use('/api/dashboard', dashboardRoutes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
