import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATE_MAP = Object.freeze({
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
});

export async function connectDB() {
  if (env.NODE_ENV !== 'production' && env.MONGODB_URI.startsWith('mongodb+srv://')) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  const connection = await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });

  console.info(
    `[DB] MongoDB connected: ${connection.connection.host}/${connection.connection.name}`
  );
  return connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.info('[DB] MongoDB disconnected gracefully');
  }
}

export function getDbStatus() {
  const state = mongoose.connection.readyState;
  return {
    stateCode: state,
    status: READY_STATE_MAP[state] || 'unknown',
    isConnected: state === 1,
    database: mongoose.connection.name || null,
  };
}
