const logger = require('../config/logger');
const { env } = require('../config/env');

class ApiError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}
const asyncHandler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
function notFound(req, res, next) { next(new ApiError(404, 'NOT_FOUND', 'المسار غير موجود')); }
function errorHandler(err, req, res, _next) {
  const status = err.status || 500;
  if (status >= 500) logger.error({ err, path: req.originalUrl }, 'خطأ داخلي');
  else logger.warn({ code: err.code, path: req.originalUrl }, 'خطأ من العميل');
  res.status(status).json({
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: status >= 500 ? 'حدث خطأ داخلي، حاول لاحقًا' : err.message,
      ...(env.NODE_ENV !== 'production' && status >= 500 ? { details: err.stack } : {}),
    },
  });
}
module.exports = { ApiError, asyncHandler, notFound, errorHandler };