import express from 'express';
import http from 'http';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';

import { connectDB, getIsMongoConnected, onMongoConnected } from './config/db.js';
import { initRedis, getIsRedisConnected } from './config/redis.js';
import { configurePassport } from './config/passport.js';
import { initSocketServer } from './services/socketService.js';
import { syncApprovedAdminsFromDb } from './services/notificationService.js';

import authRoutes from './routes/authRoutes.js';
import cmsRoutes from './routes/cmsRoutes.js';
import leadRoutes from './routes/leadRoutes.js';
import invoiceRoutes from './routes/invoiceRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import hrmsRoutes from './routes/hrmsRoutes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Enable reverse proxy trust (required for Render / cloud load balancers & OAuth HTTPS redirects)
app.set('trust proxy', 1);

// Connect to Database & Services
onMongoConnected(() => syncApprovedAdminsFromDb());
await connectDB();
initRedis();
await syncApprovedAdminsFromDb();
configurePassport();

// Security & Parsing Middleware
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(morgan('dev'));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Trust Render / reverse proxy headers so secure cookies & IP checks work properly
app.set('trust proxy', 1);

// CORS configuration for Frontend Admin & Public requests
const allowedOrigins = [
  process.env.CLIENT_URL,
  'https://cinecraftmedia.in',
  'https://www.cinecraftmedia.in',
  'https://cinecraftmedia.com',
  'https://www.cinecraftmedia.com',
  'https://cinecraftmedia.onrender.com',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
]
  .filter(Boolean)
  .map((url) => url.replace(/\/+$/, ''));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      if (process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

// Rate limiter for public endpoints
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api/v1/', apiLimiter);

// Static uploads directory for media files & generated invoice PDFs
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// Health check endpoint
app.get('/api/health', (req, res) => {
  const dbConnected = getIsMongoConnected();
  const redisConnected = getIsRedisConnected();
  res.json({
    status: 'online',
    timestamp: new Date().toISOString(),
    service: 'CineCraft Media API Engine',
    databaseConnected: dbConnected,
    redisConnected,
    persistenceMode: dbConnected ? 'mongodb' : redisConnected ? 'redis_failover' : 'memory_failover',
  });
});

// Mount Feature API Routers
app.use('/api/auth', authRoutes);
app.use('/api', cmsRoutes);
app.use('/api', leadRoutes);
app.use('/api', invoiceRoutes);
app.use('/api', analyticsRoutes);
app.use('/api/admin', notificationRoutes);
app.use('/api', hrmsRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('[API Server Error]', err.stack || err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

const server = http.createServer(app);
initSocketServer(server);

server.listen(PORT, () => {
  console.log(`[CineCraft Media Server] Running on http://localhost:${PORT}`);
  console.log(`[Client Admin UI] Configured for ${process.env.CLIENT_URL || 'http://localhost:5173'}/admin`);
});

export { app, server };
export default app;
