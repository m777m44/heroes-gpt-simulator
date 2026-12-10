const js = require('@eslint/js');
module.exports = [
  js.configs.recommended,
  { languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: {
    process: 'readonly', console: 'readonly', __dirname: 'readonly',
    require: 'readonly', module: 'readonly', Buffer: 'readonly',
  }}, rules: { eqeqeq: 'error', 'no-unused-vars': ['error', { argsIgnorePattern: '^_' }] } },
  { ignores: ['node_modules/**', 'coverage/**', 'public/**'] },
];