import js from '@eslint/js';
import ts from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';
import refresh from 'eslint-plugin-react-refresh';
import reactPerf from 'eslint-plugin-react-perf';
import prettier from 'eslint-config-prettier';
import portfolio from './Tools/NoNativeTooltip.mjs';
export default ts.config(
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'PerfResults/**',
      '.venv-fonts/**',
      '.reports/**',
      '.cache/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [...ts.configs.strictTypeChecked, ...ts.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
    },
  },
  {
    files: ['Source/**/*.tsx'],
    extends: [reactPerf.configs.flat.all],
    plugins: { 'react-hooks': hooks, 'react-refresh': refresh },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'react-refresh/only-export-components': ['error', { allowConstantExport: true }],
    },
  },
  {
    files: ['Source/**/*.{ts,tsx}'],
    plugins: { portfolio },
    rules: { 'portfolio/no-native-tooltip': 'error' },
  },
  {
    files: ['Index.html', 'Source/**/*.html'],
    plugins: { portfolio },
    processor: 'portfolio/html',
  },
  {
    files: ['Tools/**/*.mjs'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly', URL: 'readonly' } },
  },
  prettier,
);
