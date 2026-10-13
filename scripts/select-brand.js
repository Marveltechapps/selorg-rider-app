/**
 * Activates one brand for the next Metro run and native build.
 *
 *   node scripts/select-brand.js selorg
 *   node scripts/select-brand.js sodakku [development|production]
 *
 * Writes src/brands/active.generated.ts. Selorg keeps using the root `.env`, which this script
 * never writes. A partner resolves env/<brand>/.env.<mode> (see brand-env.js) into
 * env/<brand>/.env.resolved and refuses — leaving the active brand unchanged — when a
 * required key is missing, blank, or still points at Selorg.
 *
 * Restart Metro with --reset-cache afterwards, and build Android with -Pbrand=<brand>.
 */
const fs = require('fs');
const path = require('path');
const brandEnv = require('./brand-env');

const ROOT = path.join(__dirname, '..');
const BRANDS_DIR = path.join(ROOT, 'src', 'brands');
const GENERATED = path.join(BRANDS_DIR, 'active.generated.ts');
const DEFAULT_BRAND = 'selorg';
const rel = p => path.relative(ROOT, p);

const brand = process.argv[2] || DEFAULT_BRAND;
const mode = process.argv[3] || 'development';
const known = fs
  .readdirSync(BRANDS_DIR, {withFileTypes: true})
  .filter(d => d.isDirectory())
  .map(d => d.name);
if (!known.includes(brand)) {
  console.error(`[brand] Unknown brand "${brand}". Known: ${known.join(', ')}`);
  process.exit(1);
}
if (!brandEnv.MODES.includes(mode)) {
  console.error(`[brand] Unknown mode "${mode}". Known: ${brandEnv.MODES.join(', ')}`);
  process.exit(1);
}

if (brand !== DEFAULT_BRAND) {
  const partnerFile = path.join(ROOT, 'env', brand, `.env.${mode}`);
  const result = brandEnv.resolvePartnerEnv({
    brand,
    mode,
    partner: brandEnv.readEnvFile(partnerFile),
    selorg: brandEnv.readEnvFile(path.join(ROOT, '.env')),
  });
  if (result.errors.length) {
    console.error(`[brand] ${brand}/${mode} is not usable (${rel(partnerFile)}); active brand unchanged:`);
    result.errors.forEach(e => console.error(`  - ${e}`));
    process.exit(1);
  }
  fs.writeFileSync(brandEnv.resolvedPath(ROOT, brand), brandEnv.serialize(result.values));
  console.log(`[brand] ${rel(brandEnv.resolvedPath(ROOT, brand))} <- ${rel(partnerFile)} (root .env untouched)`);
  if (result.inherited.length) console.log(`[brand] inherited from Selorg (brand-neutral): ${result.inherited.join(', ')}`);
}

fs.writeFileSync(
  GENERATED,
  '// Written by scripts/select-brand.js. Commit only with selorg active.\n' +
    `export const ACTIVE_BRAND_KEY = '${brand}';\n` +
    `export const ACTIVE_BRAND_ENV = '${mode}';\n` +
    `export {default as ACTIVE_BRAND_MODULE} from './${brand}';\n`,
);

console.log(`[brand] brand=${brand} mode=${mode}`);
console.log('[brand] restart Metro with: npx react-native start --reset-cache');
