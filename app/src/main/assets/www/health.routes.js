const { Router } = require('express');
const store = require('../lib/store');
const router = Router();
router.get('/healthz', (req, res) => res.json({ status: 'ok', uptime: Math.floor(process.uptime()) }));
router.get('/readyz', (req, res) => {
  if (!(store.users instanceof Map)) return res.status(503).json({ status: 'not ready' });
  res.json({ status: 'ready' });
});
module.exports = router;