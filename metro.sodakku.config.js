/**
 * Sodakku-only Metro configuration.
 *
 *   node scripts/sodakku-metro.js
 *
 * Wraps the shared metro.config.js and swaps in the Sodakku transformer, which
 * routes dev API discovery to the local Sodakku backend on port 3334.
 */
const fs = require('fs');
const path = require('path');
process.env.APP_BRAND = 'sodakku';

// The shared metro.config.js rewrites a tracked LAN-host file on start.
// Sodakku Metro must not change that shared file.
const sharedDevHosts = path.resolve(__dirname, 'src', 'config', 'devHosts.generated.ts');
const originalWrite = fs.writeFileSync;
fs.writeFileSync = function sodakkuGuard(file, ...rest) {
  if (typeof file === 'string' && path.resolve(file) === sharedDevHosts) return undefined;
  return originalWrite.call(this, file, ...rest);
};
let config;
try {
  config = require('./metro.config.js');
} finally {
  fs.writeFileSync = originalWrite;
}
config.transformer = {
  ...config.transformer,
  babelTransformerPath: path.resolve(__dirname, 'scripts', 'sodakku-metro-transformer.js'),
};
config.cacheVersion = `${config.cacheVersion || ''}:sodakku-dev-api-3334`;
module.exports = config;
