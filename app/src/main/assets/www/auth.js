const { jwtVerify } = require('jose');
const store = require('../lib/store');
const { secret } = require('../lib/tokens');
const { ApiError } = require('../lib/errors');

async function requireAuth(req, res, next) {
  try {
    const h = req.headers.authorization || '';
    if (!h.startsWith('Bearer ')) throw new Error('missing');
    const { payload } = await jwtVerify(h.slice(7), secret(), { algorithms: ['HS256'] });
    const user = store.findUserById(payload.sub);
    if (!user) throw new Error('no user');
    req.user = user;
    next();
  } catch {
    next(new ApiError(401, 'UNAUTHORIZED', 'غير مصرح، سجّل الدخول أولًا')); // لا تسريب لسبب الفشل
  }
}
module.exports = { requireAuth };