const env = require('../config/env');
const { AppError } = require('../utils/apiResponse');

function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  const errors = Array.isArray(err.errors) ? err.errors : [];

  // Handle common Prisma ORM errors consistently
  if (err.code === 'P2002') {
    statusCode = 409;
    message = 'A record with this unique value already exists.';
  } else if (err.code === 'P2025') {
    statusCode = 404;
    message = 'Requested record was not found.';
  } else if (err.code === 'P2003') {
    statusCode = 400;
    message = 'Invalid reference: related record does not exist.';
  }

  if (statusCode >= 500 && env.nodeEnv !== 'development') {
    message = 'Internal server error';
  }

  if (env.nodeEnv === 'development' && statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors.length > 0 ? { errors } : {}),
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
