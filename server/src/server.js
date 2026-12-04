import http from 'node:http';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import {
  startRecurringExpenseScheduler,
  stopRecurringExpenseScheduler,
} from './jobs/recurringExpenseJob.js';
import { Expense } from './models/Expense.js';
import { initSocketServer } from './socket/socketServer.js';

let server;

async function startServer() {
  try {
    await connectDB();
    await Expense.syncIndexes();

    if (env.NODE_ENV !== 'test') {
      startRecurringExpenseScheduler();
    }

    server = http.createServer(app);
    initSocketServer(server);

    server.listen(env.PORT, () => {
      console.info(
        `[SERVER] my₹spend API listening on http://localhost:${env.PORT}${env.API_PREFIX} (${env.NODE_ENV})`
      );
    });
  } catch (error) {
    console.error('[SERVER] Failed to start:', error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.info(`[SERVER] Received ${signal}, shutting down gracefully...`);
  stopRecurringExpenseScheduler();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
