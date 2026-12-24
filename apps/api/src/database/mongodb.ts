import mongoose from 'mongoose';
import { env } from '../config/env.js';

let isDisconnecting = false;

function registerConnectionListeners(): void {
  mongoose.connection.on('connected', () => {
    console.info('MongoDB connection established.');
  });

  mongoose.connection.on('error', (error: Error) => {
    console.error('MongoDB connection error:', error.message);
  });

  mongoose.connection.on('disconnected', () => {
    if (!isDisconnecting) {
      console.error('MongoDB unexpectedly disconnected.');
    }
  });

  mongoose.connection.on('reconnected', () => {
    console.info('MongoDB reconnected successfully.');
  });
}

export async function connectMongoDB(): Promise<void> {
  registerConnectionListeners();

  await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000,
    maxPoolSize: 10,
    minPoolSize: 0,
    autoIndex: env.NODE_ENV !== 'production',
  });

  console.info('MongoDB initial connection successful.');
}

export async function disconnectMongoDB(): Promise<void> {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  isDisconnecting = true;

  try {
    await mongoose.disconnect();
    console.info('MongoDB disconnected intentionally.');
  } finally {
    isDisconnecting = false;
  }
}
