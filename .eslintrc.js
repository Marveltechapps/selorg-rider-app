module.exports = {
  root: true,
  env: {es2020: true},
  extends: '@react-native',
  rules: {
    // Conditional/derived styles (border + background reacting to selection
    // state) are idiomatic here and kept inline next to the logic that drives
    // them. Static styles still live in StyleSheet.create.
    'react-native/no-inline-styles': 'off',
    // `void promise()` marks intentional fire-and-forget calls.
    'no-void': ['warn', {allowAsStatement: true}],
  },
};
