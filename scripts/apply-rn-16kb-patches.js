#!/usr/bin/env node
/**
 * Re-applies 16 KB page-size build patches to react-native@0.75.4 after npm install.
 * Safe to run repeatedly (idempotent string replaces).
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'node_modules', 'react-native');
if (!fs.existsSync(root)) {
  console.error('react-native not installed');
  process.exit(1);
}

function replaceInFile(rel, pairs) {
  const file = path.join(root, rel);
  let text = fs.readFileSync(file, 'utf8');
  let changed = false;
  for (const [from, to] of pairs) {
    if (text.includes(to)) continue;
    if (!text.includes(from)) {
      console.warn(`skip (pattern missing): ${rel}`);
      continue;
    }
    text = text.replace(from, to);
    changed = true;
  }
  if (changed) {
    fs.writeFileSync(file, text);
    console.log(`patched ${rel}`);
  } else {
    console.log(`ok ${rel}`);
  }
}

replaceInFile('ReactAndroid/build.gradle.kts', [[
`            "-DANDROID_STL=c++_shared",
            "-DANDROID_TOOLCHAIN=clang",
            // Due to https://github.com/android/ndk/issues/1693 we're losing Android
            // specific compilation flags. This can be removed once we moved to NDK 25/26
            "-DANDROID_USE_LEGACY_TOOLCHAIN_FILE=ON")`,
`            "-DANDROID_STL=c++_shared",
            "-DANDROID_TOOLCHAIN=clang",
            // 16 KB page-size support (Google Play / Android 15+). Backported from RN 0.76+.
            "-DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON")
        // NDK 27 clang treats VLAs in C++ as errors; RN 0.75 MethodInvoker still uses them.
        cppFlags("-Wno-error=vla-cxx-extension", "-Wno-vla-cxx-extension")`
]]);

replaceInFile('ReactAndroid/hermes-engine/build.gradle.kts', [[
`            "-DHERMES_ENABLE_INTL=True",
            // Due to https://github.com/android/ndk/issues/1693 we're losing Android
            // specific compilation flags. This can be removed once we moved to NDK 25/26
            "-DANDROID_USE_LEGACY_TOOLCHAIN_FILE=ON")`,
`            "-DHERMES_ENABLE_INTL=True",
            // 16 KB page-size support (Google Play / Android 15+). Backported from RN 0.76+.
            "-DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON")`
]]);

replaceInFile('gradle/libs.versions.toml', [
  // NDK 27.1 + ANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES (NDK 28 breaks RN 0.75 Folly).
  ['ndkVersion = "26.1.10909125"', 'ndkVersion = "27.1.12297006"'],
  ['ndkVersion = "28.2.13676358"', 'ndkVersion = "27.1.12297006"'],
  ['agp = "8.5.0"', 'agp = "8.10.1"'],
  ['fbjni = "0.6.0"', 'fbjni = "0.7.0"'],
  ['fresco = "3.2.0"', 'fresco = "3.4.0"'],
]);

replaceInFile('ReactAndroid/hermes-engine/build.gradle.kts', [[
`          // We flatten the unzip as the tarball contains a \`facebook-hermes-<SHA>\`
          // folder at the top level.
          if (this.path.startsWith("facebook-hermes-")) {
            this.path = this.path.substringAfter("/")
          }`,
`          // We flatten the unzip as the tarball contains a \`facebook-hermes-<SHA>\`
          // or \`meta-hermes-<SHA>\` folder at the top level.
          if (this.path.startsWith("facebook-hermes-") || this.path.startsWith("meta-hermes-")) {
            this.path = this.path.substringAfter("/")
          }`
]]);

console.log('RN 16KB patches applied.');
