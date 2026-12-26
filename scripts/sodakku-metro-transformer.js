/**
 * Sodakku-only Metro transformer.
 *
 * Used only by scripts/sodakku-metro.js (APP_BRAND=sodakku). It points the
 * shared dev API host discovery at the local Sodakku backend port 3334.
 * The shared metro.config.js and the shared source files are not changed.
 */
'use strict';
const os = require('os');
const path = require('path');
const upstream = require('@react-native/metro-babel-transformer');
const root = path.join(__dirname, '..');
const TARGETS = [
  {
    "file": "src/config/environment.ts",
    "from": "const DEV_API_PORT = 3333;",
    "to": "const DEV_API_PORT = 3334;"
  }
];

function lanHosts() {
  const hosts = [];
  for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
    if (/vethernet|virtualbox|vmware|wsl|hyper-v|loopback|docker/i.test(name)) continue;
    for (const a of addrs || []) {
      if (a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')) hosts.push(a.address);
    }
  }
  return hosts;
}

function normalize(p) {
  return path.relative(root, p).split(path.sep).join('/');
}

module.exports = {
  transform(params) {
    const rel = normalize(params.filename);
    if (rel === 'src/config/devHosts.generated.ts') {
      const src = params.src.replace(
        /export const DEV_LAN_HOSTS: string\[\] = \[[^\]]*\];/,
        `export const DEV_LAN_HOSTS: string[] = ${JSON.stringify(lanHosts())};`,
      );
      return upstream.transform({ ...params, src });
    }
    const target = TARGETS.find((t) => t.file === rel);
    if (target && params.src.includes(target.from)) {
      return upstream.transform({ ...params, src: params.src.split(target.from).join(target.to) });
    }
    return upstream.transform(params);
  },
  getCacheKey() {
    return `${upstream.getCacheKey()}:sodakku-dev-api-3334`;
  },
};
