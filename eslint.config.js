// @ts-check
// ESLint for tajweed-frontend: Angular's recommended rules, the accessibility rules of templates, and the author's
// rule «comments on the code everywhere» (AGENTS.md §1) in its TypeScript form: every class, method, function,
// interface, property and exported constant has a TSDoc comment (eslint-plugin-jsdoc). Lint must stay at 0 errors.
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const jsdoc = require('eslint-plugin-jsdoc');

module.exports = defineConfig([
  {
    ignores: ['dist/**', '.angular/**', 'coverage/**', 'tools/**'],
  },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    plugins: { jsdoc },
    rules: {
      '@angular-eslint/directive-selector': ['error', { type: 'attribute', prefix: 'tj', style: 'camelCase' }],
      '@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'tj', style: 'kebab-case' }],
      'no-console': ['error', { allow: ['error'] }],
      'jsdoc/require-jsdoc': ['error', {
        publicOnly: false,
        require: { ClassDeclaration: true, MethodDefinition: true, FunctionDeclaration: true },
        contexts: ['TSInterfaceDeclaration', 'TSPropertySignature', 'PropertyDefinition', 'TSTypeAliasDeclaration',
          'ExportNamedDeclaration > VariableDeclaration'],
      }],
    },
  },
  {
    files: ['**/*.spec.ts'],
    rules: { 'jsdoc/require-jsdoc': 'off' },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      // `tj-text-field` holds the native field: a <label> around it labels it.
      '@angular-eslint/template/label-has-associated-control': ['error', { controlComponents: ['tj-text-field'] }],
      // The author's rule (2026-12-11: «خلي كله في ال wrappers»): pages use the wrappers of shared/component/general
      // — tj-button, tj-icon-button, tj-choice, tj-toggle-group, tj-switch, tj-select, tj-text-field, tj-file-button —
      // never a native control, so every control comes from Angular Material and its look from design 3.
      'no-restricted-syntax': ['error', {
        selector: '*[name=/^(button|input|textarea|select)$/][children]',
        message: 'Use a wrapper of shared/component/general (tj-button, tj-choice, tj-text-field …), not a native control.',
      }],
    },
  },
  {
    // The wrappers themselves hold the native controls.
    files: ['src/app/shared/component/general/**/*.html', 'src/app/shared/component/general/**/*.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
]);
