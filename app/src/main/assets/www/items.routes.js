const { Router } = require('express');
const { z } = require('zod');
const store = require('../lib/store');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { ApiError, asyncHandler } = require('../lib/errors');

const router = Router();
router.use(requireAuth);

const itemSchema = z.object({
  title: z.string().trim().min(1, 'العنوان مطلوب').max(120),
  description: z.string().trim().max(2000).default(''),
  status: z.enum(['todo', 'doing', 'done']).default('todo'),
});
const patchSchema = itemSchema.partial().refine(v => Object.keys(v).length > 0, { message: 'لا توجد بيانات للتحديث' });
const paging = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
const pub = i => ({ id: i.id, title: i.title, description: i.description, status: i.status, createdAt: i.createdAt, updatedAt: i.updatedAt });
const notFound = () => new ApiError(404, 'NOT_FOUND', 'العنصر غير موجود');

router.get('/', asyncHandler(async (req, res) => {
  const p = paging.safeParse(req.query);
  if (!p.success) throw new ApiError(400, 'VALIDATION_ERROR', 'معامل ترقيم غير صالح');
  const { data, meta } = store.listItems(req.user.id, p.data);
  res.json({ data: data.map(pub), meta });
}));
router.post('/', validate(itemSchema), asyncHandler(async (req, res) => {
  res.status(201).json({ data: pub(store.createItem(req.user.id, req.body)) });
}));
router.get('/:id', (req, res, next) => {
  const i = store.getItem(req.params.id, req.user.id);
  i ? res.json({ data: pub(i) }) : next(notFound());
});
router.patch('/:id', validate(patchSchema), (req, res, next) => {
  const i = store.updateItem(req.params.id, req.user.id, req.body);
  i ? res.json({ data: pub(i) }) : next(notFound());
});
router.delete('/:id', (req, res, next) => {
  store.deleteItem(req.params.id, req.user.id) ? res.status(204).end() : next(notFound());
});
module.exports = router;