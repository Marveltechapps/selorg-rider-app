const {profilePathFor, resolveBuildBrand} = require('./brand.config');

module.exports = {
  preset: 'react-native',
  // Same build-time brand selection as Metro (APP_BRAND, unset = selorg).
  moduleNameMapper: {
    '^@active-brand-profile$': profilePathFor(resolveBuildBrand()),
  },
  setupFiles: ['./jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(@react-native|react-native|@react-native-async-storage|@react-native-community|@react-navigation|react-native-gesture-handler|react-native-screens|react-native-safe-area-context|react-native-svg)/)',
  ],
};
