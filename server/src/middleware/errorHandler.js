const { ZodError } = require('zod');

function errorHandler(err, req, res, _next) {
  console.error(`[API Error] ${req.method} ${req.originalUrl}:`, err.message);

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation error',
      details: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message }))
    });
  }

  if (err.code === 'P2002') {
    return res.status(409).json({
      error: 'A record with this unique value already exists.'
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      error: 'Requested record was not found.'
    });
  }

  const status = err.status || 500;
  return res.status(status).json({
    error: err.message || 'Internal server error'
  });
}

module.exports = errorHandler;
