# تنظيف كامل
rm -rf node_modules dist coverage

# تثبيت نظيف
npm install

# فحوصات الجودة
npm run typecheck    # ✅ 0 errors
npm run lint         # ✅ 0 warnings, 0 errors
npm run format:check # ✅ 0 files need formatting
npm run test         # ✅ 1+ passing tests

# بناء إنتاجي
npm run build        # ✅ dist/ generated، < 500KB gzip

# تشغيل محلي
npm run dev &        # ✅ localhost:5173 loads، WebGL2 check passes

# Git commit تقليدي
git add -A
git commit -m "feat(M1): foundation — Vite + TS Strict + ESLint + Vitest + Husky
- Full file scaffold per architecture [13]
- WebGL2 bootstrap with i18n-ready loading screen
- Zero errors, zero warnings across all checks
- README (AR/EN), CHANGELOG, MIT LICENSE"