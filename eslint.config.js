import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'node_modules', 'coverage']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs['recommended-latest'],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      // ── Variables & Types ──────────────────────────────────────────────────
      'no-var': 'error',                          // Always use const/let
      'prefer-const': 'error',                    // Prefer const over let where possible
      'no-unused-vars': ['error', {
        varsIgnorePattern: '^[A-Z_]|^_',          // Allow CONSTANTS, _unused, _err
        argsIgnorePattern: '^_',                  // Allow _unusedArg
        caughtErrorsIgnorePattern: '^_',          // Allow catch (_err) {}
        ignoreRestSiblings: true,
      }],
      'eqeqeq': ['error', 'always'],              // Always use === not ==

      // ── Console & Debugging ────────────────────────────────────────────────
      'no-console': ['warn', { allow: ['warn', 'error', 'info'] }], // Disallow plain console.log
      'no-debugger': 'error',                     // No debugger statements in production

      // ── Code Quality ───────────────────────────────────────────────────────
      'no-duplicate-imports': 'error',            // Merge duplicate import statements
      'no-template-curly-in-string': 'warn',      // Catch accidental "${var}" in plain strings
      'no-useless-rename': 'error',               // import { a as a } → import { a }
      'object-shorthand': ['warn', 'always'],     // { x: x } → { x }
      'prefer-template': 'warn',                  // 'a' + b → `a${b}`

      // ── React-Specific ─────────────────────────────────────────────────────
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
])
