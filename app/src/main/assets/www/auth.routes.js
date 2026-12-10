const { Router } = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const store = require('../lib/store');
const { hashToken, signAccessToken, setRefreshCookie, clearRefreshCookie } = require('../lib/tokens');
const { validate } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { authLimiter } = require('../middleware/security');
const { ApiError, asyncHandler } = require('../lib/errors');
const { env } = require('../config/env');

const router = Router();
const creds = z.object({
  email: z.string().trim().toLowerCase().email('بريد إلكتروني غير صالح'),
  password: z.string().min(12, 'كلمة المرور 12 حرفًا على الأقل').max(128),
});
const publicUser = u => ({ id: u.id, name: u.name, email: u.email, createdAt: u.createdAt });

router.post('/register', authLimiter, validate(creds.extend({ name: z.string().trim().min(2).max(80) })), asyncHandler(async (req, res) => {
  if (store.findUserByEmail(req.body.email)) throw new ApiError(409, 'EMAIL_EXISTS', 'البريد مسجل مسبقًا');
  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const user = store.createUser({ name: req.body.name, email: req.body.email, passwordHash });
  setRefreshCookie(res, user.id);
  res.status(201).json({ data: { user: publicUser(user), accessToken: await signAccessToken(user.id) } });
}));

router.post('/login', authLimiter, validate(creds), asyncHandler(async (req, res) => {
  const user = store.findUserByEmail(req.body.email);
  let ok = false;
  if (user) ok = await bcrypt.compare(req.body.password, user.passwordHash);
  else await bcrypt.hash(req.body.password, 12); // توحيد التوقيت ضد تعداد المستخدمين
  if (!user || !ok) throw new ApiError(401, 'INVALID_CREDENTIALS', 'بيانات الدخول غير صحيحة');
  setRefreshCookie(res, user.id);
  res.json({ data: { user: publicUser(user), accessToken: await signAccessToken(user.id) } });
}));

router.post('/refresh', authLimiter, asyncHandler(async (req, res) => {
  if (req.headers.origin && !env.corsOrigins.includes(req.headers.origin))
    throw new ApiError(403, 'CORS_FORBIDDEN', 'مصدر غير مسموح');
  const raw = req.cookies.refresh_token;
  if (!raw) throw new ApiError(401, 'UNAUTHORIZED', 'غير مصرح');
  const rec = store.consumeRefreshToken(hashToken(raw)); // Rotation: القديم يُبطل
  if (!rec) { clearRefreshCookie(res); throw new ApiError(401, 'UNAUTHORIZED', 'جلسة منتهية، سجّل من جديد'); }
  const user = store.findUserById(rec.userId);
  if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'غير مصرح');
  setRefreshCookie(res, user.id);
  res.json({ data: { accessToken: await signAccessToken(user.id) } });
}));

router.post('/logout', (req, res) => {
  if (req.cookies.refresh_token) store.consumeRefreshToken(hashToken(req.cookies.refresh_token));
  clearRefreshCookie(res);
  res.status(204).end();
});

router.get('/me', requireAuth, (req, res) => res.json({ data: publicUser(req.user) }));
module.exports = router;