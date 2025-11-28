import { config } from '../config/config.js';
import logger from '../utils/logger.js';

export function notFound(req, res, next) {
  if (res.headersSent) return next();
  res.status(404).json({ error: 'not_found', message: 'Route not found' });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const payload = {
    error: err.code || (status >= 500 ? 'internal_error' : 'bad_request'),
    message: err.message || 'An error occurred',
  };
  if (config.env !== 'production' && err.stack) payload.details = { stack: err.stack };
  logger.error('Request error', { status, ...payload });
  res.status(status).json(payload);
}
