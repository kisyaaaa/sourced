// Jest config for the Firestore rules tests (Node environment, emulator on 127.0.0.1:8080).
module.exports = {
  preset: 'jest-expo/node',
  testMatch: ['<rootDir>/rules-tests/**/*.test.ts'],
  testTimeout: 30000,
};
