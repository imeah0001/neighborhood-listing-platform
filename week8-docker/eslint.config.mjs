import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: ['**/node_modules/**', '**/dist/**']
  },
  {
    files: ['api/*.js'],
    extends: [js.configs.recommended],
    languageOptions: {globals: globals.node}
  },
  {
    files: ['client/src/**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended
    ],
    languageOptions: {globals: globals.browser}
  }
);
