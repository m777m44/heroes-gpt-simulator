const { ApiError } = require('../lib/errors');
function validate(schema) {
  return (req, res, next) => {
    const r = schema.safeParse(req.body);
    if (!r.success) return next(new ApiError(400, 'VALIDATION_ERROR', r.error.issues[0]?.message || 'بيانات غير صحيحة'));
    req.body = r.data;
    next();
  };
}
module.exports = { validate };