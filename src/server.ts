import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { database } from './database/database';

// Routes

import authRoutes from './routes/auth';
import eventRoutes from './routes/events';
import swapRoutes from './routes/swap';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api', swapRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'SlotSwapper API is running!' });
});

// Initialize database and start server
const startServer = async () => {
  try {
    await database.initDatabase();
    
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);
      console.log(`🔗 API Base: http://localhost:${PORT}/api`);
      console.log(`🔐 Auth routes: http://localhost:${PORT}/api/auth`);
      console.log(`📅 Event routes: http://localhost:${PORT}/api/events`);
      console.log(`🔄 Swap routes: http://localhost:${PORT}/api/swap`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();