import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  // Ignore built output, cypress files, and config files
  globalIgnores([
    'dist/**',
    'node_modules/**',
    'cypress/**',
    'cypress.config.js',
    'vite.config.js',
    'eslint.config.js',
  ]),
  {
    files: ['src/**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // Disable exhaustive deps since it flags normal effect patterns in this React 19 / Vite template
      'react-hooks/exhaustive-deps': 'off',
      // Disable custom/experimental rule that flags setState in useEffect
      'react-hooks/set-state-in-effect': 'off',
      // Allow multiple exports in one file (AuthContext)
      'react-refresh/only-export-components': 'off',
      // Allow unused vars prefixed with underscore or React
      'no-unused-vars': ['warn', {
        varsIgnorePattern: '^_|^React$',
        argsIgnorePattern: '^_',
        caughtErrorsIgnorePattern: '^_|^err$'
      }],
      'no-use-before-define': 'off'
    }
  },
])
