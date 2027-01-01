const mongoose = require('mongoose');
const { env } = require('./environment');

let isConnected = false;

const connectDB = async (uri = env.mongoUri) => {
  if (!uri) {
    throw new Error('MONGO_URI is not configured. Check your environment variables.');
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => {
    isConnected = true;
  });

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
  });

  mongoose.connection.on('error', (err) => {
    isConnected = false;
    if (!env.isTest) {
      console.error('[MongoDB] Connection error:', err.message);
    }
  });

  const conn = await mongoose.connect(uri, {
    autoIndex: true,
    serverSelectionTimeoutMS: 10000,
  });

  isConnected = true;
  if (!env.isTest) {
    console.log(`[MongoDB] Connected: ${conn.connection.host}`);
  }
  return conn;
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    isConnected = false;
  }
};

const getDBStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    connected: mongoose.connection.readyState === 1,
    state: states[mongoose.connection.readyState] || 'unknown',
  };
};

module.exports = { connectDB, disconnectDB, getDBStatus };
