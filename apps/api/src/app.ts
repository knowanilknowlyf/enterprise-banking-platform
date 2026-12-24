import express from 'express';

import { createCustomerModule } from './customers/index.js';

const app = express();

// Global middleware
app.use(express.json());

// Health check
app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Banking API is running',
    timestamp: new Date().toISOString(),
  });
});

// Feature modules
app.use('/api/v1/customers', createCustomerModule());

export default app;
