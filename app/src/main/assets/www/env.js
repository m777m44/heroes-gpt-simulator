const { z } = require('zod');
require('dotenv').config();

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().default('0.0.0.0'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET يجب أن يكون 32 حرفًا على الأقل'),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().positive().default(7),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  TRUST_PROXY: z.enum(['true', 'false']).default('false'),
  COOKIE_SECURE: z.enum(['true', 'false']).default('false'),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
  LOG_LEVEL: z.string().default('info'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('إعدادات غير صالحة:', parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(' | '));
  process.exit(1); // Fail Fast
}
const env = parsed.data;
if (env.NODE_ENV === 'production' && env.JWT_SECRET.includes('change-me')) {
  console.error('❌ لا يمكن استخدام JWT_SECRET الافتراضي في Production');
  process.exit(1);
}
env.corsOrigins = env.CORS_ORIGINS.split(',').map(s => s.trim()).filter(Boolean);
module.exports = { env };