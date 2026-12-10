# النسخة المرقاة v2.0.0
## التشغيل
cp .env.example .env && npm ci && npm run dev
## التحقق
npm run check && npm audit --audit-level=high
## نقاط النهاية
GET /healthz · GET /readyz
POST /api/auth/register {name,email,password}
POST /api/auth/login
POST /api/auth/refresh  (Cookie)
POST /api/auth/logout
GET  /api/auth/me        (Bearer)
CRUD /api/items?page=1&limit=20  (Bearer, ملكية المستخدم فقط)