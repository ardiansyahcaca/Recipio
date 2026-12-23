// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      // Reanimated shared values are mutable by design; this rule cannot see that pattern.
      'react-hooks/immutability': 'off',
      // Fetching data and syncing route params in effects is the intended pattern here.
      'react-hooks/set-state-in-effect': 'off',
      // eslint-config-expo's import resolver needs a native binding that does not
      // load on every Node version. TypeScript already checks module resolution.
      'import/no-unresolved': 'off',
      'import/no-duplicates': 'off',
      'import/namespace': 'off',
    },
  },
]);
