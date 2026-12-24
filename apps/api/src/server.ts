import type { Server } from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { connectMongoDB, disconnectMongoDB } from './database/mongodb.js';

let server: Server | undefined;
let isShuttingDown = false;

async function startServer(): Promise<void> {
  try {
    // Database must be ready before accepting requests.
    await connectMongoDB();

    server = app.listen(env.API_PORT, () => {
      console.info(`Banking API running on port ${env.API_PORT}`);
    });
  } catch (error) {
    console.error('API startup failed:', error);
    await disconnectMongoDB();
    process.exitCode = 1;
  }
}

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;

  isShuttingDown = true;
  console.info(`${signal} received. Shutting down API...`);

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server?.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    }

    await disconnectMongoDB();
    console.info('API shutdown completed.');
  } catch (error) {
    console.error('Error during API shutdown:', error);
    process.exitCode = 1;
  }
}

process.once('SIGINT', () => {
  void shutdown('SIGINT');
});

process.once('SIGTERM', () => {
  void shutdown('SIGTERM');
});

void startServer();
