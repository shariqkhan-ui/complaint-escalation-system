const logger = require('../utils/logger');

function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const message = err.isOperational ? err.message : 'Internal server error';

  if (!err.isOperational) {
    logger.error('Unhandled error', err);
  }

  res.status(statusCode).json({
    status: 'error',
    message,
  });
}

module.exports = errorHandler;
