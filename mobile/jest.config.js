module.exports = {
  preset: '@react-native/jest-preset',
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-svg|@fortawesome/react-native-fontawesome)/)',
  ],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
};
