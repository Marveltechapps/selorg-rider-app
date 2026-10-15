/**
 * Runs the real scripts/select-brand.js against a throwaway copy of the project layout, so the
 * repository's own .env and generated files are never touched.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const {spawnSync} = require('child_process');
const brandEnv = require('../scripts/brand-env');

const SCRIPTS = path.join(__dirname, '..', 'scripts');
const SELORG_ENV = [
  'APP_MODE=development',
  'DEV_API_BASE_URL=http://localhost:3333/api/v1',
  'PROD_API_BASE_URL=https://api.selorg.com/api/v1',
  'API_BASE_URL=http://localhost:3333/api/v1',
  'GOOGLE_MAPS_API_KEY=selorg-maps-key',
].join('\n');
const SODAKKU_DEV = [
  'BRAND_KEY=sodakku',
  'APP_MODE=',
  'DEV_API_BASE_URL=https://dev-api.sodakku.example/api/v1',
  'GOOGLE_MAPS_API_KEY=sodakku-maps-key',
].join('\n');

const roots = [];
afterAll(() => roots.forEach(r => fs.rmSync(r, {recursive: true, force: true})));

function project(sodakkuDev = SODAKKU_DEV) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rider-brand-'));
  roots.push(root);
  fs.mkdirSync(path.join(root, 'scripts'));
  for (const f of ['select-brand.js', 'brand-env.js']) {
    fs.copyFileSync(path.join(SCRIPTS, f), path.join(root, 'scripts', f));
  }
  for (const b of ['selorg', 'sodakku']) {
    fs.mkdirSync(path.join(root, 'src', 'brands', b), {recursive: true});
  }
  fs.mkdirSync(path.join(root, 'env', 'sodakku'), {recursive: true});
  fs.writeFileSync(path.join(root, '.env'), SELORG_ENV);
  if (sodakkuDev !== null) {
    fs.writeFileSync(path.join(root, 'env', 'sodakku', '.env.development'), sodakkuDev);
  }
  return root;
}
const run = (root, ...args) =>
  spawnSync(process.execPath, [path.join(root, 'scripts', 'select-brand.js'), ...args], {cwd: root, encoding: 'utf8'});
const read = (root, rel) => fs.readFileSync(path.join(root, rel), 'utf8');

describe('rider select-brand', () => {
  it('a partner never writes the Selorg .env; brand-neutral APP_MODE is inherited, Maps key is its own', () => {
    const root = project();
    const res = run(root, 'sodakku', 'development');
    expect(res.status).toBe(0);
    expect(read(root, '.env')).toBe(SELORG_ENV);
    const resolved = brandEnv.parseEnv(read(root, 'env/sodakku/.env.resolved'));
    expect(resolved).toMatchObject({BRAND_KEY: 'sodakku', APP_MODE: 'development', GOOGLE_MAPS_API_KEY: 'sodakku-maps-key'});
    expect(resolved.PROD_API_BASE_URL).toBeUndefined();
    expect(read(root, 'src/brands/active.generated.ts')).toContain("ACTIVE_BRAND_KEY = 'sodakku'");
    expect(brandEnv.activeDotenvPath(root)).toBe(path.join(root, 'env', 'sodakku', '.env.resolved'));
  });

  it('refuses a missing file, Selorg hosts and copied values; active brand stays Selorg', () => {
    const missing = project(null);
    expect(run(missing, 'sodakku').stderr).toContain('nothing is inherited from Selorg');
    expect(fs.existsSync(path.join(missing, 'src/brands/active.generated.ts'))).toBe(false);

    const copied = project('BRAND_KEY=sodakku\nDEV_API_BASE_URL=https://dev-api.selorg.com/api/v1\nGOOGLE_MAPS_API_KEY=selorg-maps-key\n');
    const res = run(copied, 'sodakku');
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('DEV_API_BASE_URL points at a Selorg host');
    expect(res.stderr).not.toContain('GOOGLE_MAPS_API_KEY reuses the Selorg value');
    expect(res.stderr).not.toContain('selorg-maps-key');
  });

  it('production needs a public https production URL', () => {
    const root = project();
    fs.writeFileSync(
      path.join(root, 'env', 'sodakku', '.env.production'),
      'BRAND_KEY=sodakku\nAPP_MODE=production\nPROD_API_BASE_URL=http://192.168.1.4:3333/api/v1\n',
    );
    expect(run(root, 'sodakku', 'production').stderr).toContain('must be a public https URL in production');
  });

  it('Selorg selection keeps using .env and records the mode', () => {
    const root = project();
    expect(run(root, 'selorg').status).toBe(0);
    expect(read(root, '.env')).toBe(SELORG_ENV);
    expect(read(root, 'src/brands/active.generated.ts')).toContain("ACTIVE_BRAND_KEY = 'selorg'");
    expect(brandEnv.activeDotenvPath(root)).toBe(path.join(root, '.env'));
  });
});
