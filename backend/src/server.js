import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDatabase } from './config/database.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import batchRoutes from './routes/batchRoutes.js';
import marketplaceRoutes from './routes/marketplaceRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { listAdvisories } from './controllers/adminController.js';
import { queryAssistant } from './controllers/assistantController.js';
import { registerSseClient } from './services/eventBus.js';
import { requireAuth, requireSseAuth } from './middleware/authMiddleware.js';

dotenv.config();
const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['X-Ledger-SHA256'],
  })
);
app.use(express.json());

// Real-time Server-Sent Events stream
app.get('/api/events', requireSseAuth, (req, res) => registerSseClient(req, res, req.user));

// Public/auth advisory feed & grounded Voice Assistant
app.get('/api/advisories', requireAuth, listAdvisories);
app.post('/api/assistant/query', requireAuth, queryAssistant);

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api', batchRoutes);
app.use('/api', marketplaceRoutes);
app.use('/api/admin', adminRoutes);

const PORT = process.env.PORT || 5001;

connectDatabase().then(() => {
  app.listen(PORT, () => console.log(`🌾 cropWise Backend running on port ${PORT}`));
});
