/**
 * Commitlint Configuration for ShudhVaani
 *
 * Enforces conventional commit messages:
 * - feat: New feature
 * - fix: Bug fix
 * - docs: Documentation
 * - style: Code style (formatting, etc.)
 * - refactor: Code refactoring
 * - perf: Performance improvement
 * - test: Tests
 * - build: Build system changes
 * - ci: CI/CD changes
 * - chore: Maintenance tasks
 * - revert: Revert previous commit
 */
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // Type must be one of the allowed values
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'docs',
        'style',
        'refactor',
        'perf',
        'test',
        'build',
        'ci',
        'chore',
        'revert',
      ],
    ],

    // Type is required and must be lowercase
    'type-case': [2, 'always', 'lower-case'],
    'type-empty': [2, 'never'],

    // Subject rules
    'subject-case': [2, 'never', ['sentence-case', 'start-case', 'pascal-case', 'upper-case']],
    'subject-empty': [2, 'never'],
    'subject-full-stop': [2, 'never', '.'],
    'subject-max-length': [2, 'always', 72],

    // Header rules
    'header-max-length': [2, 'always', 100],

    // Body rules
    'body-leading-blank': [2, 'always'],
    'body-max-line-length': [2, 'always', 100],

    // Footer rules
    'footer-leading-blank': [2, 'always'],
    'footer-max-line-length': [2, 'always', 100],

    // Scope rules (optional)
    'scope-case': [2, 'always', 'lower-case'],
    'scope-enum': [
      1,
      'always',
      [
        'background',
        'content',
        'popup',
        'options',
        'offscreen',
        'detection',
        'models',
        'wordlists',
        'storage',
        'ui',
        'build',
        'ci',
        'deps',
        'docs',
        'tests',
      ],
    ],
  },
};
