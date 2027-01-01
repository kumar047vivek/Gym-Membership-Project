const { env, validateEnv } = require('./config/environment');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');

// Fail fast if required environment variables are missing
validateEnv({ exitOnError: true });

const PORT = process.env.PORT || env.port || 5000;

let server;

const startServer = async () => {
  try {
    await connectDB(env.mongoUri);

    server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Environment: ${env.nodeEnv} | Timezone: ${env.gymTimezone}`);
    });
  } catch (err) {
    console.error('[STARTUP ERROR] Failed to start server:', err.message);
    process.exit(1);
  }
};

const gracefulShutdown = async (signal) => {
  console.log(`\n[${signal}] Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      console.log('[SHUTDOWN] HTTP server and MongoDB connection closed.');
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED REJECTION]', reason);
});

startServer();
