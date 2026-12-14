// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: ['dist/*', '.expo/*', 'node_modules/*', '**/.wrangler/*'],
  },
  {
    // Three-layer rule (§8): presentation never talks to storage/services directly.
    files: ['app/**/*.{ts,tsx}', 'src/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['firebase', 'firebase/*'], message: 'UI must call use cases, not Firebase.' },
            {
              group: ['@react-native-async-storage/*'],
              message: 'UI must call use cases, not AsyncStorage.',
            },
            {
              group: ['expo-notifications'],
              message: 'UI must call use cases, not expo-notifications.',
            },
            { group: ['@/data/*', '**/src/data/*'], message: 'UI must not import the data layer.' },
          ],
        },
      ],
    },
  },
  {
    // Domain is pure TypeScript.
    files: ['src/domain/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-native', 'expo*', 'firebase*', '@react-native*'],
              message: 'Domain must stay pure TS.',
            },
            { group: ['@/ui/*', '@/data/*'], message: 'Domain depends on ports only.' },
          ],
        },
      ],
    },
  },
]);
