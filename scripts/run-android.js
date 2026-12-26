#!/usr/bin/env node
/**
 * `npm run android` / `npm run android:sodakku`.
 *
 * The app has one Gradle flavor per brand, so `react-native run-android` must
 * be told the variant and the application id. Brand comes from APP_BRAND
 * (unset = selorg), exactly like Metro and Babel.
 */
const path = require('path');
const {spawnSync} = require('child_process');
const {resolveBuildBrand} = require('../brand.config');

const VARIANTS = {
  selorg: {mode: 'selorgDebug', appId: 'com.selorg.rider'},
  sodakku: {mode: 'sodakkuDebug', appId: 'com.sodakku.riderapp'},
};

const brand = resolveBuildBrand();
const {mode, appId} = VARIANTS[brand];
const cli = path.join(__dirname, '..', 'node_modules', 'react-native', 'cli.js');
const result = spawnSync(
  process.execPath,
  [cli, 'run-android', `--mode=${mode}`, `--appId=${appId}`, ...process.argv.slice(2)],
  {stdio: 'inherit', env: {...process.env, APP_BRAND: brand}, cwd: path.join(__dirname, '..')},
);
process.exit(result.status === null ? 1 : result.status);
