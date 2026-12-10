const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');
const { ApiError } = require('../lib/errors');

const jsonMsg = { error: { code: 'RATE_LIMITED', message: 'محاولات كثيرة، حاول لاحقًا' } };
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false, message: jsonMsg });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: env.AUTH_RATE_LIMIT_MAX, standardHeaders: 'draft-7', legacyHeaders: false, message: jsonMsg });

function applySecurity(app) {
  app.disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy: { directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'"],
      imgSrc: ["'self'", 'data:'], objectSrc: ["'none'"], frameAncestors: ["'none'"],
      baseUri: ["'self'"], formAction: ["'self'"],
    }},
    crossOriginResourcePolicy: { policy: 'same-site' },
  }));
  app.use(compression());
  app.use(cors({
    origin(origin, cb) {
      if (!origin || env.corsOrigins.includes(origin)) return cb(null, true);
      cb(new ApiError(403, 'CORS_FORBIDDEN', 'مصدر غير مسموح'));
    },
    credentials: true, maxAge: 86400,
  }));
  app.use('/api', apiLimiter);
}
module.exports = { applySecurity, apiLimiter, authLimiter };