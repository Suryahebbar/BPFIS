import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { config } from './config/config.js';
import logger, { morganStream } from './utils/logger.js';
import apiRouter from './routes/index.js';
import path from 'path';

const app = express();

// Security headers
app.use(helmet());

// CORS
app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
  })
);

// Body parsers
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Logging
app.use(morgan('combined', { stream: morganStream }));

// Basic rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// Health
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// Serve uploaded files
app.use('/uploads', express.static(path.resolve('uploads')));

// Routers mounted under /api
app.use('/api', apiRouter);

// 404 handler
app.use((req, res, next) => {
  if (res.headersSent) return next();
  res.status(404).json({ error: 'not_found', message: 'Route not found' });
});

// Central error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || 500;
  const payload = {
    error: err.code || (status >= 500 ? 'internal_error' : 'bad_request'),
    message: err.message || 'An error occurred',
  };
  if (config.env !== 'production' && err.stack) payload.details = { stack: err.stack };
  logger.error('Request error', { status, ...payload });
  res.status(status).json(payload);
});

export default app;
