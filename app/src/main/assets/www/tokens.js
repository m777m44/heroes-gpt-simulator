const crypto = require('crypto');
const { SignJWT } = require('jose');
const store = require('./store');
const { env } = require('../config/env');

const secret = () => new TextEncoder().encode(env.JWT_SECRET);
const isSecure = () => env.NODE_ENV === 'production' || env.COOKIE_SECURE === 'true';
const hashToken = t => crypto.createHash('sha256').update(t).digest('hex');

async function signAccessToken(userId) {
  return new SignJWT({}).setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId).setIssuedAt().setExpirationTime(env.ACCESS_TOKEN_TTL)
    .sign(secret());
}
function setRefreshCookie(res, userId) {
  const raw = crypto.randomBytes(48).toString('hex');
  const maxAge = env.REFRESH_TOKEN_DAYS * 86400000;
  store.saveRefreshToken(hashToken(raw), userId, Date.now() + maxAge);
  res.cookie('refresh_token', raw, {
    httpOnly: true, secure: isSecure(), sameSite: 'strict', path: '/api/auth', maxAge,
  });
}
function clearRefreshCookie(res) {
  res.clearCookie('refresh_token', { httpOnly: true, secure: isSecure(), sameSite: 'strict', path: '/api/auth' });
}
module.exports = { secret, hashToken, signAccessToken, setRefreshCookie, clearRefreshCookie };