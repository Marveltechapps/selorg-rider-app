#!/usr/bin/env node
/**
 * Verifies 16 KB page-size compatibility of native libraries in a release APK/AAB.
 *
 * Checks:
 *   - ELF LOAD segment alignment >= 16 KB (0x4000) on 64-bit ABIs
 *   - GNU_RELRO end address / containing LOAD segment (Play RELRO rule)
 *   - zipalign -P 16 on APKs
 *
 * Usage:
 *   node scripts/verify-16kb-alignment.js [path-to.apk|aab]
 */
const {execFileSync, execSync} = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ALIGN_MIN = 0x4000;
const PAGE = 0x4000;
const appRoot = path.join(__dirname, '..');
const CHECK_ABIS = /arm64-v8a|x86_64/;

function findReadelf() {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT ||
    path.join(os.homedir(), 'AppData', 'Local', 'Android', 'Sdk');
  const ndkRoot = path.join(sdk, 'ndk');
  if (!fs.existsSync(ndkRoot)) {
    throw new Error(`NDK not found under ${ndkRoot}`);
  }
  const preferred = ['27.1.12297006', '28.2.13676358', '30.0.16138531'];
  const versions = fs.readdirSync(ndkRoot);
  const ordered = [
    ...preferred.filter(v => versions.includes(v)),
    ...versions.filter(v => !preferred.includes(v)).sort().reverse(),
  ];
  for (const v of ordered) {
    const candidate = path.join(
      ndkRoot,
      v,
      'toolchains',
      'llvm',
      'prebuilt',
      process.platform === 'win32' ? 'windows-x86_64' : `${process.platform}-x86_64`,
      'bin',
      process.platform === 'win32' ? 'llvm-readelf.exe' : 'llvm-readelf',
    );
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('llvm-readelf not found in any NDK');
}

function findZipalign() {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT ||
    path.join(os.homedir(), 'AppData', 'Local', 'Android', 'Sdk');
  const bt = path.join(sdk, 'build-tools');
  const versions = fs.readdirSync(bt).sort().reverse();
  for (const v of versions) {
    const candidate = path.join(bt, v, process.platform === 'win32' ? 'zipalign.exe' : 'zipalign');
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function defaultArtifact() {
  const candidates = [
    path.join(appRoot, 'release-builds', 'selorg-rider-app-release.aab'),
    path.join(appRoot, 'android', 'app', 'build', 'outputs', 'bundle', 'release', 'app-release.aab'),
    path.join(appRoot, 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk'),
    'C:/nr/01/outputs/bundle/release/app-release.aab',
    'C:/nr/01/outputs/apk/release/app-release.apk',
    'C:/rider-out/selorg-rider-app-release.aab',
    'C:/rider-out/selorg-rider-app-release.apk',
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function unzipSoFiles(artifact, outDir) {
  fs.rmSync(outDir, {recursive: true, force: true});
  fs.mkdirSync(outDir, {recursive: true});
  if (process.platform === 'win32') {
    const ps = [
      `Add-Type -AssemblyName System.IO.Compression.FileSystem;`,
      `[System.IO.Compression.ZipFile]::ExtractToDirectory('${artifact.replace(/'/g, "''")}', '${outDir.replace(/'/g, "''")}')`,
    ].join(' ');
    execSync(`powershell -NoProfile -Command "${ps}"`, {stdio: 'ignore'});
  } else {
    execSync(`unzip -qq "${artifact}" -d "${outDir}"`, {stdio: 'ignore', shell: true});
  }
  const base = path.join(outDir, 'base');
  if (fs.existsSync(base) && fs.statSync(base).isFile()) {
    const baseDir = path.join(outDir, 'base_unzipped');
    fs.mkdirSync(baseDir, {recursive: true});
    if (process.platform === 'win32') {
      const ps = [
        `Add-Type -AssemblyName System.IO.Compression.FileSystem;`,
        `[System.IO.Compression.ZipFile]::ExtractToDirectory('${base.replace(/'/g, "''")}', '${baseDir.replace(/'/g, "''")}')`,
      ].join(' ');
      try {
        execSync(`powershell -NoProfile -Command "${ps}"`, {stdio: 'ignore'});
      } catch {
        /* ignore */
      }
    }
  }
}

function collectSo(dir, list = []) {
  if (!fs.existsSync(dir)) return list;
  for (const ent of fs.readdirSync(dir, {withFileTypes: true})) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) collectSo(p, list);
    else if (ent.name.endsWith('.so')) list.push(p);
  }
  return list;
}

function parseProgramHeaders(readelf, soPath) {
  const out = execFileSync(readelf, ['-lW', soPath], {encoding: 'utf8'});
  const loads = [];
  let relro = null;
  let maxAlign = 0;
  for (const raw of out.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith('LOAD')) {
      const parts = line.split(/\s+/);
      const virt = parseInt(parts[2], 16);
      const mem = parseInt(parts[5], 16);
      const align = parseInt(parts[parts.length - 1], 16);
      loads.push({virt, mem, end: virt + mem, align});
      if (!Number.isNaN(align)) maxAlign = Math.max(maxAlign, align);
    } else if (line.startsWith('GNU_RELRO')) {
      const parts = line.split(/\s+/);
      const virt = parseInt(parts[2], 16);
      const mem = parseInt(parts[5], 16);
      relro = {virt, mem, end: virt + mem};
    }
  }
  return {loads, relro, maxAlign};
}

function relroStatus(parsed) {
  if (!parsed.relro) return {ok: true, reason: 'NO_RELRO'};
  if ((parsed.relro.end % PAGE) === 0) return {ok: true, reason: 'RELRO_ALIGNED'};
  const container = parsed.loads.find(
    load => load.virt <= parsed.relro.virt && load.end >= parsed.relro.end,
  );
  if (container && container.end === parsed.relro.end) {
    return {ok: true, reason: 'RELRO_OWN_LOAD'};
  }
  return {
    ok: false,
    reason: `RELRO_BAD end=0x${parsed.relro.end.toString(16)}`,
  };
}

function main() {
  const artifact = process.argv[2] || defaultArtifact();
  if (!artifact) {
    console.error('No APK/AAB found. Pass a path or build release first.');
    process.exit(2);
  }
  console.log(`Checking: ${artifact}`);
  const readelf = findReadelf();
  console.log(`readelf: ${readelf}`);

  const work = path.join(os.tmpdir(), `verify-16kb-${Date.now()}`);
  try {
    unzipSoFiles(artifact, work);
    const sos = collectSo(work).filter(p => CHECK_ABIS.test(p));
    if (sos.length === 0) {
      console.error('No 64-bit .so libraries found in artifact');
      process.exit(3);
    }

    const bad = [];
    const good = [];
    for (const so of sos.sort()) {
      const parsed = parseProgramHeaders(readelf, so);
      const relro = relroStatus(parsed);
      const alignOk = parsed.maxAlign >= ALIGN_MIN;
      const ok = alignOk && relro.ok;
      const rel = path.relative(work, so);
      console.log(
        `${ok ? 'OK ' : 'BAD'} align=0x${parsed.maxAlign.toString(16)} ${relro.reason} ${rel}`,
      );
      (ok ? good : bad).push({rel, align: parsed.maxAlign, relro: relro.reason});
    }

    const zipalign = findZipalign();
    if (zipalign && artifact.endsWith('.apk')) {
      try {
        const zipOut = execFileSync(zipalign, ['-c', '-P', '16', '-v', '4', artifact], {
          encoding: 'utf8',
        });
        const last = zipOut.trim().split(/\r?\n/).pop();
        console.log(`zipalign -P 16: ${last}`);
      } catch (e) {
        console.error('zipalign -P 16 failed');
        if (e.stdout) console.error(e.stdout);
        process.exit(1);
      }
    }

    console.log(`\nSummary: ${good.length} OK, ${bad.length} BAD (64-bit LOAD >= 0x4000 and RELRO)`);
    if (bad.length) {
      console.error('Incompatible libraries:');
      for (const b of bad) {
        console.error(`  align=0x${b.align.toString(16)} ${b.relro} ${b.rel}`);
      }
      process.exit(1);
    }
    console.log('All 64-bit native libraries are 16 KB page-size compatible.');
  } finally {
    fs.rmSync(work, {recursive: true, force: true});
  }
}

main();
