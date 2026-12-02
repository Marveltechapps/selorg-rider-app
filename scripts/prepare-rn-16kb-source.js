#!/usr/bin/env node
/**
 * Prepares /tmp/rn-075 + /tmp/hermes-src for 16 KB page-size from-source builds.
 * Required because Hermes CMake breaks when the checkout path contains spaces.
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const appRoot = path.join(__dirname, '..');
const rnSrc = path.join(appRoot, 'node_modules', 'react-native');
const hermesTar = path.join(rnSrc, 'sdks', 'download', 'hermes.tar.gz');
const outRn = '/tmp/rn-075';
const outHermes = '/tmp/hermes-src';
const extractDir = '/tmp/hermes-extract-16kb';

function run(cmd) {
  console.log(`$ ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
}

if (!fs.existsSync(rnSrc)) {
  console.error('react-native missing; run npm install first');
  process.exit(1);
}

// Ensure local RN patches (NDK 28, flexible page sizes, fbjni/fresco) are applied.
run(`node "${path.join(__dirname, 'apply-rn-16kb-patches.js')}"`);

if (!fs.existsSync(hermesTar)) {
  console.error(`Missing ${hermesTar}. Run a Gradle configure once to download Hermes.`);
  process.exit(1);
}

run(`rm -rf "${outHermes}" "${extractDir}"`);
fs.mkdirSync(extractDir, { recursive: true });
run(`tar -xzf "${hermesTar}" -C "${extractDir}"`);
const nested = fs
  .readdirSync(extractDir)
  .map((n) => path.join(extractDir, n))
  .find((p) => fs.existsSync(path.join(p, 'CMakeLists.txt')));
if (!nested) {
  console.error('Could not find Hermes CMakeLists.txt in tarball');
  process.exit(1);
}
run(`cp -R "${nested}" "${outHermes}"`);
run(`rm -rf "${extractDir}"`);

run(`rm -rf "${outRn}"`);
fs.mkdirSync(outRn, { recursive: true });
run(
  `rsync -a --exclude 'sdks/hermes' --exclude 'ReactAndroid/.cxx' --exclude 'ReactAndroid/hermes-engine/.cxx' --exclude 'ReactAndroid/build' --exclude 'ReactAndroid/hermes-engine/build' "${rnSrc}/" "${outRn}/"`,
);
run(`ln -sfn "${outHermes}" "${outRn}/sdks/hermes"`);

// Build-from-source resolves codegen as a sibling of /tmp/rn-075.
const nm = path.join(appRoot, 'node_modules');
const codegen = path.join(nm, '@react-native', 'codegen');
fs.mkdirSync('/tmp/@react-native', { recursive: true });
run(`ln -sfn "${codegen}" /tmp/@react-native/codegen`);
run(`ln -sfn "${codegen}" /tmp/react-native-codegen`);
fs.mkdirSync(path.join(outRn, 'node_modules'), { recursive: true });
for (const pkg of ['mkdirp', 'jsc-android', '@react-native']) {
  run(`ln -sfn "${path.join(nm, pkg)}" "${path.join(outRn, 'node_modules', pkg)}"`);
}

console.log('Prepared', outRn, 'and', outHermes);
