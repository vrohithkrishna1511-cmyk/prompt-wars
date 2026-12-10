import { env } from '../config/env.js';

export function errorHandler(err, req, res, _next) {
  console.error(`[Server Error] ${req.method} ${req.originalUrl}:`, err);

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: details[0] || 'Validation error', details });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'Duplicate record already exists.' });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource identifier.' });
  }

  return res.status(err.statusCode || 500).json({
    message: err.message || 'Internal server error',
    code: err.code || 'INTERNAL_ERROR',
    ...(env.nodeEnv !== 'production' ? { stack: err.stack } : {}),
  });
}
